-- V49 pilot: separate permanent artist auth, moderated public exhibitions.
-- Run in Supabase SQL Editor after reviewing; does not modify existing drawing tables.
begin;
create table if not exists public.ps_live_exhibitions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  payload jsonb not null,
  state text not null default 'pending' check (state in ('pending','published','private')),
  updated_at timestamptz not null default now(),
  check (octet_length(payload::text) <= 4194304)
);
alter table public.ps_live_exhibitions enable row level security;
revoke all on public.ps_live_exhibitions from public, anon, authenticated;
-- Only the narrowly scoped RPCs below can access this table.
create or replace function public.ps_gallery_submit(p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); a jsonb; eid uuid;
begin
  if uid is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false'
    or not exists(select 1 from auth.users u where u.id=uid and u.email_confirmed_at is not null)
  then raise exception 'Verified artist account required'; end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text)>4194304
    or coalesce(p_payload->>'name','') !~ '[^[:space:]]' or length(p_payload->>'name')>80
    or coalesce(p_payload->>'title','') !~ '[^[:space:]]' or length(p_payload->>'title')>100
    or length(coalesce(p_payload->>'bio',''))>600
    or coalesce(p_payload->>'style','') not in ('classic','modern','atelier')
    or coalesce(p_payload->>'adult','false') <> 'true' or coalesce(p_payload->>'rights','false') <> 'true'
    or coalesce(jsonb_typeof(p_payload->'artworks'),'') <> 'array'
  then raise exception 'Invalid exhibition'; end if;
  if jsonb_array_length(p_payload->'artworks') not between 1 and 8 then raise exception 'Choose 1 to 8 artworks'; end if;
  if (p_payload->>'portrait') is not null and ((p_payload->>'portrait') !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$' or length(p_payload->>'portrait')>600000) then raise exception 'Invalid portrait'; end if;
  for a in select value from jsonb_array_elements(p_payload->'artworks') loop
    if jsonb_typeof(a)<>'object' or coalesce(a->>'title','') !~ '[^[:space:]]' or length(a->>'title')>80
      or coalesce(a->>'medium','') not in ('Graphite','Charcoal','Watercolor','Oil','Acrylic','Ink','Mixed media','Other')
      or coalesce(a->>'year','') !~ '^([0-9]{4})?$'
      or coalesce(a->>'image','') !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'
      or length(a->>'image')>900000
      or (a->>'price' is not null and (coalesce(a->>'currency','') not in ('USD','EUR','TRY') or jsonb_typeof(a->'price')<>'number'))
    then raise exception 'Invalid artwork'; end if;
    if a->>'price' is not null and ((a->>'price')::numeric < .01 or (a->>'price')::numeric > 1000000) then raise exception 'Invalid price'; end if;
  end loop;
  -- Rebuild allowlisted keys; never expose email, owner UUID, or arbitrary fields.
  p_payload := jsonb_build_object('name',p_payload->>'name','title',p_payload->>'title','bio',coalesce(p_payload->>'bio',''),'style',p_payload->>'style','portrait',p_payload->>'portrait','artworks',
      (select jsonb_agg(jsonb_build_object('title',v->>'title','medium',v->>'medium','year',coalesce(v->>'year',''),'image',v->>'image','price',v->'price','currency',v->>'currency') order by ord) from jsonb_array_elements(p_payload->'artworks') with ordinality as t(v,ord)));
  insert into public.ps_live_exhibitions(owner_id,payload,state) values(uid,p_payload,'pending')
  on conflict(owner_id) do update set payload=excluded.payload,state='pending',updated_at=now() returning id into eid;
  return jsonb_build_object('id',eid,'state','pending');
end $$;
create or replace function public.ps_gallery_mine()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id',id,'state',state,'updated_at',updated_at) from public.ps_live_exhibitions where owner_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false'
$$;
create or replace function public.ps_gallery_unpublish()
returns jsonb language sql security definer set search_path = '' as $$
  with changed as (update public.ps_live_exhibitions set state='private',updated_at=now() where owner_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false' returning id,state)
  select jsonb_build_object('id',id,'state',state) from changed
$$;
create or replace function public.ps_gallery_visit(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select payload from public.ps_live_exhibitions where id=p_id and state='published'
$$;
revoke all on function public.ps_gallery_submit(jsonb),public.ps_gallery_mine(),public.ps_gallery_unpublish(),public.ps_gallery_visit(uuid) from public, anon, authenticated;
grant execute on function public.ps_gallery_submit(jsonb),public.ps_gallery_mine(),public.ps_gallery_unpublish() to authenticated;
grant execute on function public.ps_gallery_visit(uuid) to anon,authenticated;
commit;
-- Moderation (SQL editor only): review the exact payload before approving.
-- update public.ps_live_exhibitions set state='published' where id='EXHIBITION_UUID' and state='pending' and updated_at='REVIEWED_TIMESTAMP';
-- Every edit resets status to pending. Public access is immediately removed by unpublish.
