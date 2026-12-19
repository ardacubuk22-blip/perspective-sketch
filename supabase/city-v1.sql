-- Artist City v1: a shared city. Verified artists publish buildings and a studio; everyone can see them.
-- Run ONCE in the Supabase SQL Editor of the main project. It adds new tables and functions only and does not touch existing ones.
-- Rules:
--   * only a signed-in artist with a confirmed email can publish; they must confirm they are an adult and own the work
--   * published work shows at once (no approval step); three different artists reporting a studio hides it automatically
--   * the public can only call the read functions at the bottom; tables are closed to everyone
-- To hide or restore something yourself (SQL Editor):
--   update public.ps_city_studios_v1 set state='hidden' where id='STUDIO_UUID';      -- hides the studio window
--   update public.ps_city_buildings_v1 set state='hidden' where id='BUILDING_UUID';  -- hides the building
--   update ... set state='published', reports=0 ... ;                                 -- restores
begin;

create table if not exists public.ps_city_studios_v1 (
  id uuid primary key default gen_random_uuid(),            -- public id (never the account id)
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  profile jsonb not null,
  state text not null default 'published' check (state in ('published','hidden')),
  reports int not null default 0,
  updated_at timestamptz not null default now(),
  check (octet_length(profile::text) <= 4194304)
);
create table if not exists public.ps_city_buildings_v1 (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slot int not null unique check (slot between 0 and 199),   -- place in the shared city
  name text not null check (char_length(name) between 1 and 60),
  doc jsonb not null,                                        -- the Surface drawing, exactly as the artist drew it
  state text not null default 'published' check (state in ('published','hidden')),
  updated_at timestamptz not null default now(),
  check (octet_length(doc::text) <= 1572864)
);
create index if not exists ps_city_buildings_owner_v1 on public.ps_city_buildings_v1(owner_id);
create table if not exists public.ps_city_reports_v1 (
  studio_id uuid not null references public.ps_city_studios_v1(id) on delete cascade,
  reporter uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (studio_id, reporter)
);
alter table public.ps_city_studios_v1 enable row level security;
alter table public.ps_city_buildings_v1 enable row level security;
alter table public.ps_city_reports_v1 enable row level security;
revoke all on public.ps_city_studios_v1, public.ps_city_buildings_v1, public.ps_city_reports_v1 from public, anon, authenticated;

-- a confirmed, non-anonymous account
create or replace function public.ps_city_artist_v1() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false'
     or not exists (select 1 from auth.users u where u.id = uid and u.email_confirmed_at is not null)
  then raise exception 'Verified artist account required'; end if;
  return uid;
end $$;

-- studio: name, what I do, about me, up to 8 paintings (JPEG pictures)
create or replace function public.ps_city_save_studio_v1(p_profile jsonb, p_adult boolean, p_rights boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.ps_city_artist_v1(); w jsonb; clean jsonb; sid uuid; last_at timestamptz;
begin
  if coalesce(p_adult,false) is not true or coalesce(p_rights,false) is not true then raise exception 'Confirm you are an adult and the work is yours'; end if;
  if p_profile is null or jsonb_typeof(p_profile) <> 'object' or octet_length(p_profile::text) > 4194304
     or coalesce(p_profile->>'name','') !~ '[^[:space:]]' or length(p_profile->>'name') > 40
     or length(coalesce(p_profile->>'craft','')) > 100 or length(coalesce(p_profile->>'bio','')) > 300
     or coalesce(jsonb_typeof(p_profile->'works'),'') <> 'array' or jsonb_array_length(p_profile->'works') > 8
  then raise exception 'Invalid studio'; end if;
  for w in select value from jsonb_array_elements(p_profile->'works') loop
    if jsonb_typeof(w) <> 'object' or length(coalesce(w->>'title','')) > 80
       or coalesce(w->>'medium','') not in ('Graphite','Charcoal','Watercolor','Oil','Acrylic','Ink','Mixed media','Other')
       or coalesce(w->>'year','') !~ '^([0-9]{4})?$'
       or coalesce(w->>'image','') !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$' or length(w->>'image') > 600000
    then raise exception 'Invalid painting'; end if;
  end loop;
  select updated_at into last_at from public.ps_city_studios_v1 where owner_id = uid;
  if last_at is not null and last_at > now() - interval '5 seconds' then raise exception 'Please wait a moment'; end if;
  -- rebuild with allowed keys only
  clean := jsonb_build_object('name', p_profile->>'name', 'craft', coalesce(p_profile->>'craft',''), 'bio', coalesce(p_profile->>'bio',''),
    'works', coalesce((select jsonb_agg(jsonb_build_object('title', coalesce(v->>'title',''), 'medium', v->>'medium', 'year', coalesce(v->>'year',''), 'image', v->>'image') order by ord)
                       from jsonb_array_elements(p_profile->'works') with ordinality as t(v, ord)), '[]'::jsonb));
  insert into public.ps_city_studios_v1(owner_id, profile) values (uid, clean)
  on conflict (owner_id) do update set profile = excluded.profile, updated_at = now() returning id into sid;
  return jsonb_build_object('studio', sid);
end $$;

-- building: the Surface drawing placed in the shared city. At most 3 per artist.
create or replace function public.ps_city_publish_building_v1(p_name text, p_doc jsonb, p_slot int, p_adult boolean, p_rights boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.ps_city_artist_v1(); s int; bid uuid; last_at timestamptz;
begin
  if coalesce(p_adult,false) is not true or coalesce(p_rights,false) is not true then raise exception 'Confirm you are an adult and the work is yours'; end if;
  if not exists (select 1 from public.ps_city_studios_v1 where owner_id = uid) then raise exception 'Set up your studio first'; end if;
  if p_name is null or p_name !~ '[^[:space:]]' or length(p_name) > 60 or p_doc is null or jsonb_typeof(p_doc) <> 'object'
     or coalesce(jsonb_typeof(p_doc->'planes'),'') <> 'array' or jsonb_array_length(p_doc->'planes') not between 1 and 80
     or octet_length(p_doc::text) > 1572864
  then raise exception 'Invalid building'; end if;
  perform pg_advisory_xact_lock(7001);
  if p_slot is not null then
    select id, updated_at into bid, last_at from public.ps_city_buildings_v1 where slot = p_slot and owner_id = uid;
    if bid is null then raise exception 'That place is not yours'; end if;
    s := p_slot;
  else
    if (select count(*) from public.ps_city_buildings_v1 where owner_id = uid) >= 3 then raise exception 'You can place up to 3 buildings'; end if;
    select min(g) into s from generate_series(0, 199) g where not exists (select 1 from public.ps_city_buildings_v1 b where b.slot = g);
    if s is null then raise exception 'The city is full'; end if;
  end if;
  if last_at is not null and last_at > now() - interval '5 seconds' then raise exception 'Please wait a moment'; end if;
  insert into public.ps_city_buildings_v1(owner_id, slot, name, doc, state) values (uid, s, btrim(p_name), p_doc, 'published')
  on conflict (slot) do update set name = excluded.name, doc = excluded.doc, state = 'published', updated_at = now() returning id into bid;
  return jsonb_build_object('id', bid, 'slot', s);
end $$;

create or replace function public.ps_city_unpublish_building_v1(p_slot int)
returns jsonb language sql security definer set search_path = '' as $$
  with gone as (delete from public.ps_city_buildings_v1 where slot = p_slot and owner_id = (select public.ps_city_artist_v1()) returning slot)
  select jsonb_build_object('removed', count(*)) from gone
$$;

create or replace function public.ps_city_mine_v1()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := public.ps_city_artist_v1();
begin
  return jsonb_build_object(
    'studio', (select jsonb_build_object('id', id, 'state', state) from public.ps_city_studios_v1 where owner_id = uid),
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'slot', slot, 'name', name, 'state', state) order by slot) from public.ps_city_buildings_v1 where owner_id = uid), '[]'::jsonb));
end $$;

-- three different signed-in artists reporting a studio hide it (and its buildings) until you review it
create or replace function public.ps_city_report_v1(p_studio uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.ps_city_artist_v1(); n int; own uuid;
begin
  select owner_id into own from public.ps_city_studios_v1 where id = p_studio;
  if own is null or own = uid then raise exception 'Nothing to report'; end if;
  insert into public.ps_city_reports_v1(studio_id, reporter, reason) values (p_studio, uid, left(coalesce(p_reason,''), 200)) on conflict do nothing;
  select count(*) into n from public.ps_city_reports_v1 where studio_id = p_studio;
  update public.ps_city_studios_v1 set reports = n, state = case when n >= 3 then 'hidden' else state end where id = p_studio;
  if n >= 3 then update public.ps_city_buildings_v1 set state = 'hidden' where owner_id = own; end if;
  return jsonb_build_object('reports', n);
end $$;

-- public reads. The list is small; the drawing and the studio load only when someone opens them.
create or replace function public.ps_city_list_v1()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'slot', b.slot, 'name', b.name, 'studio', s.id, 'artist', s.profile->>'name', 'updated', b.updated_at) order by b.slot), '[]'::jsonb)
  from public.ps_city_buildings_v1 b join public.ps_city_studios_v1 s on s.owner_id = b.owner_id
  where b.state = 'published' and s.state = 'published'
$$;
create or replace function public.ps_city_building_v1(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', b.id, 'slot', b.slot, 'name', b.name, 'doc', b.doc)
  from public.ps_city_buildings_v1 b join public.ps_city_studios_v1 s on s.owner_id = b.owner_id
  where b.id = p_id and b.state = 'published' and s.state = 'published'
$$;
create or replace function public.ps_city_studio_v1(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select s.profile from public.ps_city_studios_v1 s where s.id = p_id and s.state = 'published'
$$;

revoke all on function public.ps_city_artist_v1(), public.ps_city_save_studio_v1(jsonb,boolean,boolean), public.ps_city_publish_building_v1(text,jsonb,int,boolean,boolean),
  public.ps_city_unpublish_building_v1(int), public.ps_city_mine_v1(), public.ps_city_report_v1(uuid,text),
  public.ps_city_list_v1(), public.ps_city_building_v1(uuid), public.ps_city_studio_v1(uuid) from public, anon, authenticated;
grant execute on function public.ps_city_save_studio_v1(jsonb,boolean,boolean), public.ps_city_publish_building_v1(text,jsonb,int,boolean,boolean),
  public.ps_city_unpublish_building_v1(int), public.ps_city_mine_v1(), public.ps_city_report_v1(uuid,text) to authenticated;
grant execute on function public.ps_city_list_v1(), public.ps_city_building_v1(uuid), public.ps_city_studio_v1(uuid) to anon, authenticated;
-- ps_city_artist_v1 is only used inside the functions above (they run as their owner), so nobody can call it directly.
commit;
