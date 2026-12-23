-- Artist City paint, v1: what artists paint on the streets, trees and house walls, seen by everyone in the city.
-- Run ONCE in the Supabase SQL Editor of the main project, after city-v1.sql. It adds new tables and functions only.
-- Rules:
--   * only a signed-in artist with a confirmed email can share; they must confirm they are an adult and own the work
--   * one painting for each artist; saving again replaces it; nobody can change or rub out another artist's painting
--   * a painting shows at once, for 30 days after it was last saved
--   * two artists, or four visitors, reporting a painting hide it until you look at it. Saving again does not bring it back.
-- To look after it yourself (SQL Editor):
--   select id, name, state, reports, updated_at from public.ps_city_paint_v1 order by updated_at desc;          -- see all
--   update public.ps_city_paint_v1 set state='hidden' where id='PAINT_UUID';                                    -- hide
--   delete from public.ps_city_paint_reports_v1 where paint_id='PAINT_UUID';                                    -- restore, step 1
--   update public.ps_city_paint_v1 set state='published', reports=0 where id='PAINT_UUID';                      -- restore, step 2
begin;

create table if not exists public.ps_city_paint_v1 (
  id uuid primary key default gen_random_uuid(),            -- public id (never the account id)
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  paint jsonb not null check (octet_length(paint::text) <= 400000),
  state text not null default 'published' check (state in ('published','hidden')),
  reports int not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists ps_city_paint_updated_v1 on public.ps_city_paint_v1(updated_at);
create table if not exists public.ps_city_paint_reports_v1 (
  paint_id uuid not null references public.ps_city_paint_v1(id) on delete cascade,
  reporter uuid not null,
  artist boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (paint_id, reporter)
);
alter table public.ps_city_paint_v1 enable row level security;
alter table public.ps_city_paint_reports_v1 enable row level security;
revoke all on public.ps_city_paint_v1, public.ps_city_paint_reports_v1 from public, anon, authenticated;

-- true when every value is a whole number a stroke can have
create or replace function public.ps_city_paint_numbers_v1(a jsonb, lo int, hi int)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(a) is distinct from 'array' then false else
    jsonb_array_length(a) between lo and hi
    and not exists (select 1 from jsonb_array_elements(a) v where jsonb_typeof(v) <> 'number')
    and not exists (select 1 from jsonb_array_elements(a) v where case when jsonb_typeof(v) = 'number' then abs(v::text::numeric) > 12000 else true end) end
$$;

create or replace function public.ps_city_paint_save_v1(p_name text, p_paint jsonb, p_adult boolean, p_rights boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.ps_city_artist_v1(); nm text := btrim(coalesce(p_name,'')); o jsonb; k text; clean jsonb := '[]'::jsonb; parts jsonb[] := '{}'; n int := 0; last_at timestamptz; pid uuid; st text;
begin
  if coalesce(p_adult,false) is not true or coalesce(p_rights,false) is not true then raise exception 'Confirm you are an adult and the work is yours'; end if;
  if nm = '' or char_length(nm) > 40 or nm ~ '[[:cntrl:]<>@]' or nm ~* '(https?:|www\.|\.(com|net|org|info|xyz|ir|ru|co|me|io|app|site|online|shop)([^[:alpha:]]|$))'
     or length(regexp_replace(nm, '[^0-9]', '', 'g')) >= 7
     or lower(regexp_replace(nm, '[^a-zA-Z]', '', 'g')) ~ 'fuck|shit|bitch|cunt|pussy|asshole|slut|whore|nigg|fagg|nazi|porn|orospu|siktir|yarrak|amcik|kahpe'
  then raise exception 'Choose another artist name'; end if;
  if p_paint is null or jsonb_typeof(p_paint) <> 'object' or octet_length(p_paint::text) > 400000 or coalesce(jsonb_typeof(p_paint->'ops'),'') <> 'array'
     or jsonb_array_length(p_paint->'ops') not between 1 and 4000 then raise exception 'Invalid painting'; end if;
  select updated_at into last_at from public.ps_city_paint_v1 where owner_id = uid;
  if last_at is not null and last_at > now() - interval '5 seconds' then raise exception 'Please wait a moment'; end if;
  for o in select value from jsonb_array_elements(p_paint->'ops') loop
    if jsonb_typeof(o) <> 'object' or coalesce(o->>'c','x') !~ '^(#[0-9a-fA-F]{6})?$' then raise exception 'Invalid painting'; end if;
    k := coalesce(o->>'k','');
    if k in ('tree','dab') then
      if jsonb_typeof(o->'t') is distinct from 'number' or (o->>'t') !~ '^[0-9]{1,4}$' then raise exception 'Invalid painting'; end if;
      if k = 'tree' then parts := parts || jsonb_build_object('k', k, 't', (o->>'t')::int, 'c', o->>'c'); n := n + 1; continue; end if;
    elsif k = 'fill' then
      if o->>'c' = '' or not public.ps_city_paint_numbers_v1(o->'p', 4, 4) or not public.ps_city_paint_numbers_v1(o->'s', 2, 2) then raise exception 'Invalid painting'; end if;
      parts := parts || jsonb_build_object('k', k, 'w', 0, 'c', o->>'c', 'p', o->'p', 's', o->'s'); n := n + 2; continue;
    elsif k not in ('brush','roller','pencil','spray','bucket','eraser') then raise exception 'Invalid painting'; end if;
    if (k = 'eraser' and o->>'c' <> '') or (k not in ('eraser','dab') and o->>'c' = '') or jsonb_typeof(o->'w') is distinct from 'number' then raise exception 'Invalid painting'; end if;
    if (o->>'w')::numeric not between 0.01 and 3 or not public.ps_city_paint_numbers_v1(o->'p', 2, 2402) or jsonb_array_length(o->'p') % 2 <> 0
       or (o ? 's' and jsonb_typeof(o->'s') <> 'null' and not public.ps_city_paint_numbers_v1(o->'s', 2, 2)) then raise exception 'Invalid painting'; end if;
    n := n + jsonb_array_length(o->'p') / 2; if n > 40000 then raise exception 'This painting is too big to share'; end if;
    -- rebuild with allowed keys only
    parts := parts || (jsonb_build_object('k', k, 'w', o->'w', 'c', o->>'c', 'p', o->'p') || case when k = 'dab' then jsonb_build_object('t', (o->>'t')::int) when jsonb_typeof(o->'s') = 'array' then jsonb_build_object('s', o->'s') else '{}'::jsonb end);
  end loop;
  clean := jsonb_build_object('v', 1, 'ops', to_jsonb(parts));
  insert into public.ps_city_paint_v1(owner_id, name, paint) values (uid, nm, clean)
  on conflict (owner_id) do update set name = excluded.name, paint = excluded.paint, updated_at = now() returning id, state into pid, st;
  return jsonb_build_object('id', pid, 'state', st);
end $$;

create or replace function public.ps_city_paint_mine_v1()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := public.ps_city_artist_v1();
begin return coalesce((select jsonb_build_object('id', id, 'name', name, 'state', state, 'updated', updated_at) from public.ps_city_paint_v1 where owner_id = uid), '{}'::jsonb); end $$;

create or replace function public.ps_city_paint_remove_v1()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.ps_city_artist_v1(); n int;
begin -- a hidden painting stays on file until it has been looked at
  delete from public.ps_city_paint_v1 where owner_id = uid and state = 'published'; get diagnostics n = row_count; return jsonb_build_object('removed', n);
end $$;

create or replace function public.ps_city_paint_report_v1(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); own uuid; a int; n int; art boolean;
begin
  if uid is null then raise exception 'Sign in first'; end if;
  select owner_id into own from public.ps_city_paint_v1 where id = p_id and state = 'published';
  if own is null or own = uid then raise exception 'Nothing to report'; end if;
  if (select count(*) from public.ps_city_paint_reports_v1 where reporter = uid and created_at > now() - interval '1 day') >= 10 then raise exception 'Too many reports today'; end if;
  art := coalesce(auth.jwt()->>'is_anonymous','true') = 'false' and exists (select 1 from auth.users u where u.id = uid and u.email_confirmed_at is not null);
  insert into public.ps_city_paint_reports_v1(paint_id, reporter, artist) values (p_id, uid, art) on conflict do nothing;
  select count(*) filter (where artist), count(*) into a, n from public.ps_city_paint_reports_v1 where paint_id = p_id;
  update public.ps_city_paint_v1 set reports = n, state = case when a >= 2 or n >= 4 then 'hidden' else state end where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- public reads: a short list first, then each painting by itself
create or replace function public.ps_city_paint_list_v1()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'updated', x.updated_at, 'size', octet_length(x.paint::text)) order by x.updated_at desc), '[]'::jsonb)
  from (select * from public.ps_city_paint_v1 where state = 'published' and updated_at > now() - interval '30 days' order by updated_at desc limit 40) x
$$;
create or replace function public.ps_city_paint_get_v1(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select paint from public.ps_city_paint_v1 where id = p_id and state = 'published' and updated_at > now() - interval '30 days'
$$;

revoke all on function public.ps_city_paint_numbers_v1(jsonb,int,int), public.ps_city_paint_save_v1(text,jsonb,boolean,boolean), public.ps_city_paint_mine_v1(), public.ps_city_paint_remove_v1(),
  public.ps_city_paint_report_v1(uuid), public.ps_city_paint_list_v1(), public.ps_city_paint_get_v1(uuid) from public, anon, authenticated;
grant execute on function public.ps_city_paint_save_v1(text,jsonb,boolean,boolean), public.ps_city_paint_mine_v1(), public.ps_city_paint_remove_v1(), public.ps_city_paint_report_v1(uuid) to authenticated;
grant execute on function public.ps_city_paint_list_v1(), public.ps_city_paint_get_v1(uuid) to anon, authenticated;
commit;
