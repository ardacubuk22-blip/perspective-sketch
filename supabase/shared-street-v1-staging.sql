-- Perspective Sketch disposable staging: apply after creator V58 + V59.
begin;
create table public.ps_street_members_v1 (
 user_id uuid primary key references public.ps_creator_profiles(user_id) on delete cascade
);
create table public.ps_street_houses_v1 (
 plot smallint primary key check(plot between 0 and 5),
 owner_id uuid not null unique references public.ps_street_members_v1(user_id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 48),
 art text not null check(char_length(art)<=100000),
 rev uuid not null default gen_random_uuid(),
 published_at timestamptz not null default now()
);
alter table public.ps_street_members_v1 enable row level security;
alter table public.ps_street_houses_v1 enable row level security;
alter table public.ps_street_members_v1 force row level security;
alter table public.ps_street_houses_v1 force row level security;
revoke all on public.ps_street_members_v1,public.ps_street_houses_v1 from public,anon,authenticated;
create function public.ps_street_actor_v1() returns uuid
language plpgsql stable security definer set search_path='' as $$
declare u uuid := public.ps59_actor();
begin
 if not exists(select 1 from public.ps_street_members_v1 where user_id=u) then
  raise exception 'Pilot invitation required' using errcode='42501';
 end if;
 return u;
end $$;
create function public.ps_street_png_v1(p text) returns boolean
language plpgsql immutable set search_path='' as $$
declare b bytea;
begin
 if p is null or char_length(p)>100000 or p !~ '^data:image/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$' then return false; end if;
 b:=pg_catalog.decode(pg_catalog.substr(p,23),'base64');
 if pg_catalog.octet_length(b)<57 or substring(b from 1 for 16)<>pg_catalog.decode('89504e470d0a1a0a0000000d49484452','hex') or
 substring(b from octet_length(b)-11 for 12)<>pg_catalog.decode('0000000049454e44ae426082','hex') then return false; end if;
 -- Bound decoded pixel dimensions even when a caller bypasses the client.
 return substring(b from 17 for 4) between pg_catalog.decode('00000001','hex') and pg_catalog.decode('000001e0','hex')
  and substring(b from 21 for 4) between pg_catalog.decode('00000001','hex') and pg_catalog.decode('000001e0','hex');
exception when invalid_parameter_value or data_exception then return false;
end $$;
create function public.ps_street_map_v1() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('plot',h.plot,'title',h.title,'art',h.art,
  'artist',p.display_name,'handle',p.handle) order by h.plot),'[]'::jsonb)
 from public.ps_street_houses_v1 h join public.ps_creator_profiles p on p.user_id=h.owner_id;
$$;
create function public.ps_street_mine_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid := public.ps_street_actor_v1();
begin
 return (select jsonb_build_object('plot',plot,'title',title,'rev',rev) from public.ps_street_houses_v1 where owner_id=u);
end $$;
create function public.ps_street_publish_v1(p_plot integer,p_title text,p_art text,p_consent boolean,p_revision uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps_street_actor_v1(); out_rev uuid;
begin
 if p_plot is null or p_plot not between 0 and 5 or p_title is null or char_length(btrim(p_title)) not between 1 and 48 or
  p_consent is distinct from true or not public.ps_street_png_v1(p_art) then
  raise exception 'Invalid artwork or publication consent missing' using errcode='22023';
 end if;
 -- Serialize writes for the same artist and let the two unique constraints arbitrate concurrent claims.
 perform 1 from public.ps_street_members_v1 where user_id=u for update;
 if not found then raise exception 'Pilot invitation required' using errcode='42501'; end if;
 if p_revision is null then
  insert into public.ps_street_houses_v1(plot,owner_id,title,art) values(p_plot,u,btrim(p_title),p_art)
   on conflict do nothing returning rev into out_rev;
 else
  update public.ps_street_houses_v1 set title=btrim(p_title),art=p_art,rev=gen_random_uuid(),published_at=now()
  where plot=p_plot and owner_id=u and rev=p_revision returning rev into out_rev;
 end if;
 if out_rev is null then raise exception 'Plot or version no longer available' using errcode='23505'; end if;
 return out_rev;
end $$;
create function public.ps_street_withdraw_v1(p_plot integer,p_revision uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps_street_actor_v1();
begin
 delete from public.ps_street_houses_v1 where plot=p_plot and owner_id=u and rev=p_revision;
 return found;
end $$;
revoke all on function public.ps_street_actor_v1(),public.ps_street_png_v1(text),public.ps_street_map_v1(),
 public.ps_street_mine_v1(),public.ps_street_publish_v1(integer,text,text,boolean,uuid),public.ps_street_withdraw_v1(integer,uuid)
 from public,anon,authenticated;
grant execute on function public.ps_street_map_v1() to anon,authenticated;
grant execute on function public.ps_street_mine_v1(),public.ps_street_publish_v1(integer,text,text,boolean,uuid),public.ps_street_withdraw_v1(integer,uuid) to authenticated;
commit;
