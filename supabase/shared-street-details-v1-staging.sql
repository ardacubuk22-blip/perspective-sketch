-- Disposable staging only; apply after shared-street-v1-staging.sql.
begin;
create table public.ps_street_interiors_v1 (
 plot smallint primary key references public.ps_street_houses_v1(plot) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 48),
 art text not null check(char_length(art)<=100000),
 rev uuid not null default gen_random_uuid()
);
create table public.ps_street_stewards_v1 (
 user_id uuid primary key references public.ps_street_members_v1(user_id) on delete cascade
);
create table public.ps_street_landscape_presets_v1 (
 zone text primary key,
 preset text not null,
 rev uuid not null default gen_random_uuid(),
 constraint ps_street_landscape_allowed_v1 check(
  (zone='flowers' and preset in ('sage','wildflowers','roses')) or
  (zone='paving' and preset in ('stone','brick','gravel'))
 )
);
alter table public.ps_street_interiors_v1 enable row level security;
alter table public.ps_street_interiors_v1 force row level security;
alter table public.ps_street_stewards_v1 enable row level security;
alter table public.ps_street_stewards_v1 force row level security;
alter table public.ps_street_landscape_presets_v1 enable row level security;
alter table public.ps_street_landscape_presets_v1 force row level security;
revoke all on public.ps_street_interiors_v1,public.ps_street_stewards_v1,
 public.ps_street_landscape_presets_v1 from public,anon,authenticated;

create function public.ps_street_details_v1() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'interiors',coalesce((select jsonb_agg(jsonb_build_object('plot',i.plot,'title',i.title,'art',i.art) order by i.plot)
   from public.ps_street_interiors_v1 i),'[]'::jsonb),
 'landscape',(select jsonb_agg(jsonb_build_object('zone',d.zone,'preset',coalesce(p.preset,d.preset)) order by d.zone)
   from (values ('flowers','sage'),('paving','stone')) d(zone,preset)
   left join public.ps_street_landscape_presets_v1 p on p.zone=d.zone)
 );
$$;

create function public.ps_street_details_mine_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=public.ps_street_actor_v1(); steward boolean;
begin
 select exists(select 1 from public.ps_street_stewards_v1 s where s.user_id=u) into steward;
 return jsonb_build_object(
  'interior',(select jsonb_build_object('plot',i.plot,'title',i.title,'rev',i.rev)
    from public.ps_street_interiors_v1 i join public.ps_street_houses_v1 h on h.plot=i.plot where h.owner_id=u),
  'steward',steward,
  'landscape',case when steward then (select jsonb_agg(jsonb_build_object('zone',d.zone,'preset',coalesce(p.preset,d.preset),'rev',p.rev) order by d.zone)
   from (values ('flowers','sage'),('paving','stone')) d(zone,preset)
   left join public.ps_street_landscape_presets_v1 p on p.zone=d.zone) else '[]'::jsonb end
 );
end $$;

create function public.ps_street_set_interior_v1(p_plot integer,p_title text,p_art text,p_consent boolean,p_house_revision uuid,p_interior_revision uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps_street_actor_v1(); out_rev uuid;
begin
 if p_plot is null or p_plot not between 0 and 5 or p_title is null or char_length(btrim(p_title)) not between 1 and 48 or
   p_consent is distinct from true or not public.ps_street_png_v1(p_art) then
  raise exception 'Invalid interior artwork or publication consent missing' using errcode='22023';
 end if;
 -- Lock the published house against withdrawal/replacement; the request must name its current revision.
 perform 1 from public.ps_street_houses_v1 h where h.plot=p_plot and h.owner_id=u and h.rev=p_house_revision for update;
 if not found then raise exception 'House or version no longer available' using errcode='23505'; end if;
 if p_interior_revision is null then
  insert into public.ps_street_interiors_v1(plot,title,art) values(p_plot,btrim(p_title),p_art)
   on conflict do nothing returning rev into out_rev;
 else
  update public.ps_street_interiors_v1 set title=btrim(p_title),art=p_art,rev=gen_random_uuid()
   where plot=p_plot and rev=p_interior_revision returning rev into out_rev;
 end if;
 if out_rev is null then raise exception 'Interior version no longer available' using errcode='23505'; end if;
 return out_rev;
end $$;

create function public.ps_street_withdraw_interior_v1(p_plot integer,p_house_revision uuid,p_interior_revision uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps_street_actor_v1();
begin
 perform 1 from public.ps_street_houses_v1 h where h.plot=p_plot and h.owner_id=u and h.rev=p_house_revision for update;
 if not found then return false; end if;
 delete from public.ps_street_interiors_v1 where plot=p_plot and rev=p_interior_revision;
 return found;
end $$;

create function public.ps_street_set_landscape_v1(p_zone text,p_preset text,p_revision uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps_street_actor_v1(); out_rev uuid;
begin
 -- Trust a server-managed assignment, never client claims or browser-stored progression.
 perform 1 from public.ps_street_stewards_v1 s where s.user_id=u for share;
 if not found then raise exception 'Street steward role required' using errcode='42501'; end if;
 if p_zone is null or p_preset is null or not (
    (p_zone='flowers' and p_preset in ('sage','wildflowers','roses')) or
    (p_zone='paving' and p_preset in ('stone','brick','gravel'))
 ) then raise exception 'Unsupported landscape preset' using errcode='22023'; end if;
 if p_revision is null then
  insert into public.ps_street_landscape_presets_v1(zone,preset) values(p_zone,p_preset)
   on conflict do nothing returning rev into out_rev;
 else
  update public.ps_street_landscape_presets_v1 set preset=p_preset,rev=gen_random_uuid()
   where zone=p_zone and rev=p_revision returning rev into out_rev;
 end if;
 if out_rev is null then raise exception 'Landscape version no longer available' using errcode='23505'; end if;
 return out_rev;
end $$;

revoke all on function public.ps_street_details_v1(),public.ps_street_details_mine_v1(),
 public.ps_street_set_interior_v1(integer,text,text,boolean,uuid,uuid),public.ps_street_withdraw_interior_v1(integer,uuid,uuid),
 public.ps_street_set_landscape_v1(text,text,uuid) from public,anon,authenticated;
grant execute on function public.ps_street_details_v1() to anon,authenticated;
grant execute on function public.ps_street_details_mine_v1(),public.ps_street_set_interior_v1(integer,text,text,boolean,uuid,uuid),
 public.ps_street_withdraw_interior_v1(integer,uuid,uuid),public.ps_street_set_landscape_v1(text,text,uuid) to authenticated;
commit;
