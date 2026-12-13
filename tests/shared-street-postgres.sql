\set ON_ERROR_STOP on
create role anon nologin;
create role authenticated nologin;
create role ps_test_migrator nologin bypassrls;
create schema auth;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to ps_test_migrator;
grant select,references on auth.users to ps_test_migrator;
grant usage,create on schema public to ps_test_migrator;
insert into auth.users values
 ('00000000-0000-0000-0000-000000000001',now(),false),
 ('00000000-0000-0000-0000-000000000002',now(),false),
 ('00000000-0000-0000-0000-000000000003',now(),false),
 ('00000000-0000-0000-0000-000000000004',null,false);
set role ps_test_migrator;
\i /qa/creator-v58-staging.sql
\i /qa/creator-v59-staging.sql
\i /qa/shared-street-v1-staging.sql
reset role;
create schema qa;
create function qa.ok(v boolean,label text) returns void language plpgsql as $$begin if v is distinct from true then raise exception 'FAIL %',label; end if; raise notice 'PASS %',label;end$$;
grant usage on schema qa to anon,authenticated;
grant execute on function qa.ok(boolean,text) to anon,authenticated;
\set png 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0d8AAAAASUVORK5CYII='
select set_config('qa.art',:'png',false);
select qa.ok(public.ps_street_png_v1(:'png'),'valid bounded PNG');
select qa.ok(not public.ps_street_png_v1('data:image/svg+xml;base64,iVBORw0KGgoAA'),'vector rejected');
insert into public.ps_creator_profiles(user_id,handle,display_name,adult_attested)
values('00000000-0000-0000-0000-000000000001','fixture_a','Artist A',true),
 ('00000000-0000-0000-0000-000000000002','fixture_b','Artist B',true),
 ('00000000-0000-0000-0000-000000000003','fixture_c','Artist C',true),
 ('00000000-0000-0000-0000-000000000004','fixture_d','Artist D',true);
insert into public.ps_street_members_v1 values('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000004');
set role anon;
select qa.ok(not has_table_privilege(current_user,'public.ps_street_houses_v1','SELECT'),'raw public read denied');
select qa.ok(not has_function_privilege(current_user,'public.ps_street_mine_v1()','execute'),'anonymous owner lookup denied');
select qa.ok(not has_function_privilege(current_user,'public.ps_street_publish_v1(integer,text,text,boolean,uuid)','execute'),'anonymous writing denied');
select qa.ok(public.ps_street_map_v1()='[]'::jsonb,'no unpublished rows');
reset role;
set role authenticated;
select qa.ok(not has_table_privilege(current_user,'public.ps_street_houses_v1','UPDATE'),'direct client write denied');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
do $$begin perform public.ps_street_mine_v1();raise exception 'unenrolled creator allowed';exception when insufficient_privilege then raise notice 'PASS creator needs invite';end$$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
do $$begin perform public.ps_street_mine_v1();raise exception 'unverified creator allowed';exception when insufficient_privilege then raise notice 'PASS email verification required';end$$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$begin perform public.ps_street_publish_v1(0,'Private draft',current_setting('qa.art'),false);raise exception 'no-consent publication allowed';exception when invalid_parameter_value then raise notice 'PASS only explicit publication';end$$;
select set_config('qa.rev_a',public.ps_street_publish_v1(0,'Cedar Court',:'png',true)::text,false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select qa.ok(public.ps_street_mine_v1() is null,'other creator cannot read owner record');
select qa.ok(not public.ps_street_withdraw_v1(0,current_setting('qa.rev_a')::uuid),'cannot remove another artist’s house');
do $$begin perform public.ps_street_publish_v1(0,'Another title',current_setting('qa.art'),true,current_setting('qa.rev_a')::uuid);raise exception 'other artist editing allowed';exception when unique_violation then raise notice 'PASS owner edit only';end$$;
do $$begin perform public.ps_street_publish_v1(0,'Race',current_setting('qa.art'),true);raise exception 'taken plot reused';exception when unique_violation then raise notice 'PASS taken plot protected';end$$;
select public.ps_street_publish_v1(1,'Brick Gable',:'png',true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select set_config('qa.rev_new',public.ps_street_publish_v1(0,'Cedar Updated',:'png',true,current_setting('qa.rev_a')::uuid)::text,false);
do $$begin perform public.ps_street_publish_v1(0,'Stale',current_setting('qa.art'),true,current_setting('qa.rev_a')::uuid);raise exception 'stale edit accepted';exception when unique_violation then raise notice 'PASS stale writer denied';end$$;
reset role;
reset request.jwt.claim.sub;
set role anon;
select qa.ok(jsonb_array_length(public.ps_street_map_v1())=2,'guest sees both published artists');
select qa.ok(public.ps_street_map_v1()->0->>'title'='Cedar Updated','latest edit visible');
select qa.ok(not ((public.ps_street_map_v1()->0) ?| array['owner_id','rev','email','draft','portrait']),'private fields absent');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select qa.ok(public.ps_street_withdraw_v1(0,current_setting('qa.rev_new')::uuid),'owner can take down');
select qa.ok(jsonb_array_length(public.ps_street_map_v1())=1,'withdrawn record gone');
