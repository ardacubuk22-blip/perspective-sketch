\set ON_ERROR_STOP on
begin;
-- Synthetic accounts and art; no production data.
insert into auth.users(id,email,email_confirmed_at)
select ('10000000-0000-0000-0000-00000000000'||i)::uuid, 'test'||i||'@example.invalid',now() from generate_series(1,4)i;
insert into auth.sessions(id,user_id)
select ('20000000-0000-0000-0000-00000000000'||i)::uuid,('10000000-0000-0000-0000-00000000000'||i)::uuid from generate_series(1,4)i;
insert into ps_artists.members(uid,handle)
select id,'artist'||right(id::text,1) from auth.users where right(id::text,1) in ('1','2','3');
insert into ps_artists.art(id,owner,title,jpeg,state) values
('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Street','/9j/'||repeat('A',100),'approved'),
('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','Gallery','/9j/'||repeat('A',100),'approved'),
('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002','Other owner','/9j/'||repeat('A',100),'approved');
create function pg_temp.login(i integer, reviewer boolean default false) returns text language sql as $$select set_config('request.jwt.claims',jsonb_build_object('sub','10000000-0000-0000-0000-00000000000'||i,'session_id','20000000-0000-0000-0000-00000000000'||i,'email','test'||i||'@example.invalid','app_metadata',jsonb_build_object('stage_reviewer',reviewer))::text,true)$$;
set local role authenticated;
select pg_temp.login(1);
do $$declare v jsonb; eid uuid;begin
 if jsonb_array_length(public.ps_artist_events('works'))<>2 then raise exception 'approved works selection';end if;
 begin perform public.ps_artist_events('create',jsonb_build_object('title','Not mine','starts_at',now()+interval '1 hour','minutes',60,'works',jsonb_build_array('30000000-0000-0000-0000-000000000003'),'consent',true));raise exception 'foreign work accepted';exception when insufficient_privilege then null;end;
 v:=public.ps_artist_events('create',jsonb_build_object('title','Opening','starts_at',now()+interval '1 hour','minutes',60,'works',jsonb_build_array('30000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000001'),'consent',true));
 if v is null or v->>'state'<>'pending' then raise exception 'create pending response %',v;end if;
 perform set_config('test.event_id',v->>'id',true);
 if public.ps_artist_events('list')<>'[]'::jsonb then raise exception 'pending leaked';end if;
 begin perform public.ps_artist_events('approve',jsonb_build_object('id',v->>'id'));raise exception 'host approved';exception when insufficient_privilege then null;end;
 begin perform public.ps_artist_events('claim',jsonb_build_object('id',v->>'id'));raise exception 'early claim';exception when insufficient_privilege then null;end;
 begin perform count(*) from ps_artists.events;raise exception 'direct table readable';exception when insufficient_privilege then null;end;
end $$;
select pg_temp.login(2);
do $$begin
 begin perform public.ps_artist_events('detail',jsonb_build_object('id',current_setting('test.event_id')));raise exception 'pending detail leaked';exception when insufficient_privilege then null;end;
end $$;
select pg_temp.login(3,true);
do $$declare v jsonb;begin
 if jsonb_array_length(public.ps_artist_events('queue'))<>1 then raise exception 'missing moderation queue';end if;
 v:=public.ps_artist_events('detail',jsonb_build_object('id',current_setting('test.event_id')));
 if v->'works'->0->>'title'<>'Gallery' or v->'works'->1->>'title'<>'Street' then raise exception 'order incorrect';end if;
 perform public.ps_artist_events('approve',jsonb_build_object('id',current_setting('test.event_id')));
end $$;
select pg_temp.login(2);
do $$declare v jsonb;begin
 if jsonb_array_length(public.ps_artist_events('list'))<>1 then raise exception 'approved event absent';end if;
 v:=public.ps_artist_events('detail',jsonb_build_object('id',current_setting('test.event_id')));
 if v->'works'<>'[]'::jsonb or v->>'attendance' is not null then raise exception 'media or attendance leaked';end if;
 begin perform public.ps_artist_events('visit',jsonb_build_object('id',current_setting('test.event_id')));raise exception 'early checkin';exception when insufficient_privilege then null;end;
end $$;
reset role;
update ps_artists.events set starts_at=now()-interval '1 minute',ends_at=now()+interval '59 minutes';
set local role authenticated;
select pg_temp.login(1);
do $$begin
 perform public.ps_artist_events('visit',jsonb_build_object('id',current_setting('test.event_id')));
 begin perform public.ps_artist_events('claim',jsonb_build_object('id',current_setting('test.event_id')));raise exception 'host counted';exception when insufficient_privilege then null;end;
end $$;
select pg_temp.login(2);
do $$declare v jsonb;begin
 v:=public.ps_artist_events('visit',jsonb_build_object('id',current_setting('test.event_id')));
 if v->>'checked_in'<>'true' or jsonb_array_length(v->'works')<>2 then raise exception 'checkin not returned %',v;end if;
 perform public.ps_artist_events('visit',jsonb_build_object('id',current_setting('test.event_id')));
end $$;
select pg_temp.login(1);
do $$declare v jsonb;begin
 v:=public.ps_artist_events('detail',jsonb_build_object('id',current_setting('test.event_id')));
 if v->>'attendance'<>'1' or v->>'qualified'<>'true' then raise exception 'duplicate checkin or false qualification %',v;end if;
 if public.ps_artist_events('claim',jsonb_build_object('id',current_setting('test.event_id')))->>'qualified'<>'true' then raise exception 'claim failed';end if;
end $$;
reset role;
insert into ps_artists.edges values ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002',true);
set local role authenticated;
select pg_temp.login(2);
do $$begin
 if public.ps_artist_events('list')<>'[]'::jsonb then raise exception 'blocked host visible';end if;
 begin perform public.ps_artist_events('visit',jsonb_build_object('id',current_setting('test.event_id')));raise exception 'blocked visit accepted';exception when insufficient_privilege then null;end;
end $$;
select pg_temp.login(4);
do $$begin
 begin perform public.ps_artist_events('list');raise exception 'nonmember accepted';exception when insufficient_privilege then null;end;
end $$;
reset role;
update ps_artists.art set state='rejected' where id='30000000-0000-0000-0000-000000000001';
set local role authenticated;
select pg_temp.login(3);
do $$begin
 if public.ps_artist_events('list')<>'[]'::jsonb then raise exception 'rejected art event visible';end if;
end $$;
reset role;
set local role anon;
do $$begin
 begin perform public.ps_artist_events('list');raise exception 'anonymous accepted';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;
\echo 'Artist live events SQL checks passed'
