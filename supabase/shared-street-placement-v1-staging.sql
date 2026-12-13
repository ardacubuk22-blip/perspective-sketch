-- Isolated invited Garden Street staging only. Existing callers and rows are unchanged.
begin;
create table public.ps_street_placement_v1(
 plot smallint primary key references public.ps_street_houses_v1(plot) on delete cascade,
 scale smallint not null check(scale between 35 and 230),
 angle smallint not null check(angle between -45 and 45),
 lean smallint not null check(lean between -32 and 32),
 depth smallint not null check(depth between 55 and 145),
 x smallint not null check(x between -54 and 54),
 y smallint not null check(y between -25 and 25)
);
alter table public.ps_street_placement_v1 enable row level security;
alter table public.ps_street_placement_v1 force row level security;
revoke all on table public.ps_street_placement_v1 from public,anon,authenticated;
create function public.ps_street_map_placement_v1() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(obj || case when q.plot is null then '{}'::jsonb else
   jsonb_build_object('pose',to_jsonb(q)-'plot') end order by (obj->>'plot')::int),'[]'::jsonb)
 from jsonb_array_elements(public.ps_street_map_v1()) entries(obj)
 left join public.ps_street_placement_v1 q on q.plot=(obj->>'plot')::int
$$;
create function public.ps_street_publish_placement_v1(
 p_plot integer,p_title text,p_art text,p_consent boolean,p_revision uuid,
 p_scale integer,p_angle integer,p_lean integer,p_depth integer,p_x integer,p_y integer) returns uuid
language plpgsql security definer set search_path='' as $$
declare out_rev uuid;
begin
 if (p_scale between 35 and 230 and p_angle between -45 and 45 and p_lean between -32 and 32 and
     p_depth between 55 and 145 and p_x between -54 and 54 and p_y between -25 and 25) is distinct from true then
  raise exception 'Invalid placement' using errcode='22023';
 end if;
 -- Existing authority, consent, artwork bounds and revision checks; the pose write is atomic.
 out_rev:=public.ps_street_publish_v1(p_plot,p_title,p_art,p_consent,p_revision);
 insert into public.ps_street_placement_v1 values(p_plot,p_scale,p_angle,p_lean,p_depth,p_x,p_y)
 on conflict(plot) do update set scale=excluded.scale,angle=excluded.angle,lean=excluded.lean,
 depth=excluded.depth,x=excluded.x,y=excluded.y;
 return out_rev;
end $$;
revoke all on function public.ps_street_map_placement_v1(),
 public.ps_street_publish_placement_v1(integer,text,text,boolean,uuid,integer,integer,integer,integer,integer,integer)
 from public,anon,authenticated;
grant execute on function public.ps_street_map_placement_v1() to anon,authenticated;
grant execute on function public.ps_street_publish_placement_v1(integer,text,text,boolean,uuid,integer,integer,integer,integer,integer,integer) to authenticated;
commit;
