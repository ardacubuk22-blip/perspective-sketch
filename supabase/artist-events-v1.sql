-- Perspective Sketch: add scheduled exhibitions to the EXISTING adult Artist Network.
-- Requires existing ps_artists.members/art/edges/flags and public.is_reviewer().
-- Never expose ps_artists in the Data API. Apply to staging first; production remains gated.
begin;
create table ps_artists.events (
 id uuid primary key default gen_random_uuid(),
 host uuid not null references ps_artists.members(uid) on delete cascade,
 title text not null check (length(title) between 1 and 64 and title !~ '[[:cntrl:]]'),
 starts_at timestamptz not null,
 ends_at timestamptz not null check (ends_at>starts_at and ends_at<=starts_at+interval '4 hours'),
 work_count smallint not null check (work_count between 1 and 8),
 state text not null default 'pending' check (state in ('pending','approved','rejected','cancelled')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz
);
create index events_calendar_v1 on ps_artists.events(starts_at,id) where state='approved';
create index events_host_v1 on ps_artists.events(host,created_at desc);
create table ps_artists.event_works (
 event_id uuid not null references ps_artists.events(id) on delete cascade,
 artwork_id uuid not null references ps_artists.art(id) on delete cascade,
 position smallint not null check (position between 1 and 8),
 primary key(event_id,position),unique(event_id,artwork_id)
);
create index event_works_art_v1 on ps_artists.event_works(artwork_id);
create table ps_artists.event_checkins (
 event_id uuid not null references ps_artists.events(id) on delete cascade,
 visitor uuid not null references ps_artists.members(uid) on delete cascade,
 checked_at timestamptz not null default now(),
 primary key(event_id,visitor)
);
create index event_checkins_visitor_v1 on ps_artists.event_checkins(visitor);
create table ps_artists.event_flags (
 event_id uuid not null references ps_artists.events(id) on delete cascade,
 reporter uuid not null references ps_artists.members(uid) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(event_id,reporter)
);
create index event_flags_reporter_v1 on ps_artists.event_flags(reporter);
alter table ps_artists.events enable row level security;
alter table ps_artists.event_works enable row level security;
alter table ps_artists.event_checkins enable row level security;
alter table ps_artists.event_flags enable row level security;
-- No direct table access; only the authorized dispatcher below.
revoke all on ps_artists.events,ps_artists.event_works,ps_artists.event_checkins,ps_artists.event_flags from public,anon,authenticated;

-- Revalidate approval and ownership on every read; deleting or rejecting any selected
-- work hides the entire scheduled collection. No copied art or second profile.
create function ps_artists.event_art_ok_v1(e uuid, viewer uuid) returns boolean
language sql stable set search_path='' as $$
 select exists(
  select 1 from ps_artists.events x where x.id=e and x.work_count=(
   select count(*) from ps_artists.event_works w join ps_artists.art a on a.id=w.artwork_id
   where w.event_id=x.id and a.owner=x.host and a.state='approved'
   and not exists(select 1 from ps_artists.flags f where f.work=a.id and f.reporter=viewer)
  )
 )
$$;
create function ps_artists.event_visible_v1(e uuid, viewer uuid) returns boolean
language sql stable set search_path='' as $$
 select exists(select 1 from ps_artists.events x where x.id=e and x.state='approved'
  and ps_artists.event_art_ok_v1(x.id,viewer)
  and not exists(select 1 from ps_artists.edges b where b.blocked and ((b.actor=viewer and b.target=x.host) or (b.actor=x.host and b.target=viewer)))
  and not exists(select 1 from ps_artists.event_flags f where f.event_id=x.id and f.reporter=viewer))
$$;
create function ps_artists.event_payload_v1(e uuid, viewer uuid, media boolean) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('id',x.id,'title',x.title,'handle',m.handle,'starts_at',x.starts_at,'ends_at',x.ends_at,'state',x.state,
  'phase',case when now()<x.starts_at then 'upcoming' when now()<x.ends_at then 'live' else 'ended' end,
  'mine',x.host=viewer,'work_count',x.work_count,
  'available',ps_artists.event_art_ok_v1(x.id,viewer),
  'checked_in',exists(select 1 from ps_artists.event_checkins c where c.event_id=x.id and c.visitor=viewer),
  'attendance',case when x.host=viewer then (select count(*) from ps_artists.event_checkins c where c.event_id=x.id) else null end,
  'qualified',x.host=viewer and x.state='approved' and x.starts_at<=now() and ps_artists.event_art_ok_v1(x.id,viewer)
    and exists(select 1 from ps_artists.event_checkins c where c.event_id=x.id),
  'works',case when media then (select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'jpeg',a.jpeg) order by w.position),'[]'::jsonb)
   from ps_artists.event_works w join ps_artists.art a on a.id=w.artwork_id
   where w.event_id=x.id and a.owner=x.host and a.state='approved'
   and not exists(select 1 from ps_artists.flags f where f.work=a.id and f.reporter=viewer)) else '[]'::jsonb end
 ) from ps_artists.events x join ps_artists.members m on m.uid=x.host where x.id=e
$$;
revoke all on function ps_artists.event_art_ok_v1(uuid,uuid),ps_artists.event_visible_v1(uuid,uuid),ps_artists.event_payload_v1(uuid,uuid,boolean) from public,anon,authenticated;

create function ps_artists.events_dispatch_v1(op text, data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); reviewer boolean; e uuid; event_row ps_artists.events%rowtype;
 names uuid[]; title_text text; start_time timestamptz; minutes integer; result jsonb;
begin
 -- Same verified non-anonymous account/session contract as the existing Artist Network;
 -- never accept a user/host/visitor ID from the request.
 if u is null or not exists(select 1 from auth.users a join auth.sessions s on s.user_id=a.id
  where a.id=u and a.email_confirmed_at is not null and a.email is not null and not a.is_anonymous and a.deleted_at is null
  and (a.banned_until is null or a.banned_until<now()) and (s.not_after is null or s.not_after>now())
  and s.id::text=auth.jwt()->>'session_id' and a.email=auth.jwt()->>'email')
  or not exists(select 1 from ps_artists.members m where m.uid=u) then
   raise exception 'Verified adult member required' using errcode='42501';
 end if;
 reviewer:=coalesce(public.is_reviewer(),false);
 if op='list' then
  select coalesce(jsonb_agg(q.payload order by q.starts_at,q.id),'[]'::jsonb) into result from (
   select x.id,x.starts_at,ps_artists.event_payload_v1(x.id,u,false) payload from ps_artists.events x
   where x.state='approved' and x.ends_at>now() and ps_artists.event_visible_v1(x.id,u)
   order by x.starts_at,x.id limit 30
  )q;return result;
 elsif op='mine' then
  select coalesce(jsonb_agg(q.payload order by q.starts_at desc,q.id),'[]'::jsonb) into result from (
   select x.id,x.starts_at,ps_artists.event_payload_v1(x.id,u,false) payload from ps_artists.events x where x.host=u order by x.starts_at desc,x.id limit 30
  )q;return result;
 elsif op='queue' then
  if not reviewer then raise exception 'Reviewer required' using errcode='42501';end if;
  select coalesce(jsonb_agg(q.payload order by q.starts_at,q.id),'[]'::jsonb) into result from (
   select x.id,x.starts_at,ps_artists.event_payload_v1(x.id,u,false) payload from ps_artists.events x
   where x.state='pending' or (x.state='approved' and exists(select 1 from ps_artists.event_flags f where f.event_id=x.id))
   order by x.starts_at,x.id limit 30
  )q;return result;
 elsif op='works' then
  return (select coalesce(jsonb_agg(q),'[]'::jsonb) from (
   select a.id,a.title,a.jpeg from ps_artists.art a where a.owner=u and a.state='approved' order by a.created desc,a.id limit 30
  )q);
 elsif op='create' then
  if data->'consent' is distinct from 'true'::jsonb then raise exception 'Consent required' using errcode='22023';end if;
  title_text:=trim(data->>'title');start_time:=(data->>'starts_at')::timestamptz;minutes:=(data->>'minutes')::integer;
  if title_text is null or length(title_text) not between 1 and 64 or title_text ~ '[[:cntrl:]]' or start_time is null or not (start_time>=now()+interval '2 minutes' and start_time<=now()+interval '90 days') or minutes is null or minutes not in (30,60,120,240) then raise exception 'Invalid exhibition details' using errcode='22023';end if;
  if jsonb_typeof(data->'works') is distinct from 'array' or jsonb_array_length(data->'works') not between 1 and 8 then raise exception 'Select one to eight works' using errcode='22023';end if;
  select array_agg(v::uuid order by ord) into names from jsonb_array_elements_text(data->'works') with ordinality as a(v,ord);
  if (select count(distinct a) from unnest(names) a)<>cardinality(names) or (select count(*) from ps_artists.art a where a.id=any(names) and a.owner=u and a.state='approved')<>cardinality(names) then raise exception 'Select your own approved works' using errcode='42501';end if;
  perform 1 from ps_artists.members where uid=u for update;
  if exists(select 1 from ps_artists.events where host=u and created_at>now()-interval '30 seconds') or
   (select count(*) from ps_artists.events where host=u and state='pending')>=3 or
   (select count(*) from ps_artists.events where host=u and ends_at>now() and state in ('pending','approved'))>=10 then raise exception 'Exhibition limit' using errcode='22023';end if;
  insert into ps_artists.events(host,title,starts_at,ends_at,work_count) values(u,title_text,start_time,start_time+make_interval(mins=>minutes),cardinality(names)) returning id into e;
  insert into ps_artists.event_works(event_id,artwork_id,position) select e,a,ord::smallint from unnest(names) with ordinality n(a,ord);
  return ps_artists.event_payload_v1(e,u,false);
 end if;
 e:=(data->>'id')::uuid;
 select * into event_row from ps_artists.events where id=e for update;
 if not found then raise exception 'Exhibition unavailable' using errcode='42501';end if;
 if op='cancel' then
  if event_row.host<>u or event_row.state not in ('pending','approved') or now()>=event_row.ends_at then raise exception 'Exhibition unavailable' using errcode='42501';end if;
  update ps_artists.events set state='cancelled' where id=e;return 'true'::jsonb;
 elsif op in ('approve','reject') then
  if not reviewer or event_row.state not in ('pending','approved') then raise exception 'Reviewer required' using errcode='42501';end if;
  if op='approve' and ((event_row.state='pending' and now()>=event_row.starts_at) or not ps_artists.event_art_ok_v1(e,null)) then raise exception 'Exhibition no longer eligible' using errcode='22023';end if;
  update ps_artists.events set state=case when op='approve' then 'approved' else 'rejected' end,reviewed_at=now() where id=e;
  delete from ps_artists.event_flags where event_id=e;return 'true'::jsonb;
 elsif op='claim' then
  if event_row.host<>u or event_row.state<>'approved' or event_row.starts_at>now() or not ps_artists.event_art_ok_v1(e,u) or not exists(select 1 from ps_artists.event_checkins where event_id=e) then raise exception 'A reviewed exhibition needs a visitor check-in' using errcode='42501';end if;
  -- The client records a ONE-TIME existing local City mission; no parallel wallet.
  return jsonb_build_object('qualified',true,'event_id',e);
 elsif op='detail' then
  if event_row.host<>u and not reviewer and not ps_artists.event_visible_v1(e,u) then raise exception 'Exhibition unavailable' using errcode='42501';end if;
  return ps_artists.event_payload_v1(e,u,reviewer or event_row.host=u);
 elsif op='report' then
  if event_row.host=u or not ps_artists.event_visible_v1(e,u) then raise exception 'Exhibition unavailable' using errcode='42501';end if;
  insert into ps_artists.event_flags(event_id,reporter) values(e,u) on conflict do nothing;return 'true'::jsonb;
 elsif op='visit' then
  if now()<event_row.starts_at or now()>=event_row.ends_at or not ps_artists.event_visible_v1(e,u) then raise exception 'Exhibition is not open' using errcode='42501';end if;
  if event_row.host<>u then insert into ps_artists.event_checkins(event_id,visitor) values(e,u) on conflict do nothing;end if;
  return ps_artists.event_payload_v1(e,u,true);
 end if;
 raise exception 'Unavailable' using errcode='42501';
end $$;
revoke all on function ps_artists.events_dispatch_v1(text,jsonb) from public,anon,authenticated;
-- Existing ps_artists is private. Public wrapper never runs with definer privileges.
grant usage on schema ps_artists to authenticated;
grant execute on function ps_artists.events_dispatch_v1(text,jsonb) to authenticated;
create function public.ps_artist_events(op text,data jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select ps_artists.events_dispatch_v1(op,data) $$;
revoke all on function public.ps_artist_events(text,jsonb) from public,anon,authenticated;
grant execute on function public.ps_artist_events(text,jsonb) to authenticated;
commit;
