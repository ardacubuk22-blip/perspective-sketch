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
 ('00000000-0000-0000-0000-000000000003',now(),false);
set role ps_test_migrator;
\i /qa/creator-v58-staging.sql
\i /qa/creator-v59-staging.sql
\i /qa/shared-street-v1-staging.sql
\i /qa/shared-street-details-v1-staging.sql
reset role;

create schema qa;
create function qa.ok(v boolean,label text) returns void language plpgsql as $$
begin
 if v is distinct from true then raise exception 'FAIL %',label; end if;
 raise notice 'PASS %',label;
end $$;
grant usage on schema qa to anon,authenticated;
grant execute on function qa.ok(boolean,text) to anon,authenticated;
select set_config('qa.art','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0d8AAAAASUVORK5CYII=',false);
insert into public.ps_creator_profiles(user_id,handle,display_name,adult_attested)
values('00000000-0000-0000-0000-000000000001','fixture_a','Artist A',true),
 ('00000000-0000-0000-0000-000000000002','fixture_b','Artist B',true),
 ('00000000-0000-0000-0000-000000000003','fixture_c','Artist C',true);
insert into public.ps_street_members_v1 values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
insert into public.ps_street_stewards_v1 values ('00000000-0000-0000-0000-000000000002');

set role anon;
select qa.ok(public.ps_street_details_v1()='{"interiors":[],"landscape":[{"zone":"flowers","preset":"sage"},{"zone":"paving","preset":"stone"}]}'::jsonb,'guest gets only public initial defaults');
select qa.ok(not has_function_privilege(current_user,'public.ps_street_set_interior_v1(integer,text,text,boolean,uuid,uuid)','execute'),'guest cannot publish');
select qa.ok(not has_function_privilege(current_user,'public.ps_street_details_mine_v1()','execute'),'guest cannot query capabilities');
reset role;
set role authenticated;
select qa.ok(not has_table_privilege(current_user,'public.ps_street_stewards_v1','INSERT'),'creator cannot self-grant stewardship');
select qa.ok(not has_table_privilege(current_user,'public.ps_street_interiors_v1','SELECT'),'creator cannot directly read raw interiors');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
do $$begin perform public.ps_street_details_mine_v1();raise exception 'uninivited actor passed';exception when insufficient_privilege then raise notice 'PASS invitation gate';end$$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select qa.ok((public.ps_street_details_mine_v1()->>'steward')::boolean=false,'plot author is not automatically a steward');
select set_config('qa.house',public.ps_street_publish_v1(0,'My house',current_setting('qa.art'),true)::text,false);
do $$begin perform public.ps_street_set_interior_v1(0,'Unpublished room',current_setting('qa.art'),false,current_setting('qa.house')::uuid);raise exception 'consent bypass';exception when invalid_parameter_value then raise notice 'PASS consent enforced';end$$;
do $$begin perform public.ps_street_set_interior_v1(0,'Invalid preview','data:image/svg+xml;base64,tEST',true,current_setting('qa.house')::uuid);raise exception 'invalid art';exception when invalid_parameter_value then raise notice 'PASS non-PNG art rejected';end$$;
do $$begin perform public.ps_street_set_landscape_v1('flowers','roses');raise exception 'author became steward';exception when insufficient_privilege then raise notice 'PASS regular author cannot alter landscape';end$$;
select set_config('qa.room',public.ps_street_set_interior_v1(0,'Living room',current_setting('qa.art'),true,current_setting('qa.house')::uuid)::text,false);
select qa.ok(public.ps_street_details_mine_v1()->'interior'->>'rev'=current_setting('qa.room'),'owner gets their interior revision');
select set_config('qa.room2',public.ps_street_set_interior_v1(0,'Room revised',current_setting('qa.art'),true,current_setting('qa.house')::uuid,current_setting('qa.room')::uuid)::text,false);
do $$begin perform public.ps_street_set_interior_v1(0,'Stale edit',current_setting('qa.art'),true,current_setting('qa.house')::uuid,current_setting('qa.room')::uuid);raise exception 'stale edit passed';exception when unique_violation then raise notice 'PASS stale room revision denied';end$$;
select qa.ok(not public.ps_street_withdraw_interior_v1(0,current_setting('qa.house')::uuid,current_setting('qa.room')::uuid),'stale room withdrawal denied');
select set_config('qa.house2',public.ps_street_publish_v1(0,'Revised exterior',current_setting('qa.art'),true,current_setting('qa.house')::uuid)::text,false);
do $$begin perform public.ps_street_set_interior_v1(0,'Stale exterior',current_setting('qa.art'),true,current_setting('qa.house')::uuid,current_setting('qa.room2')::uuid);raise exception 'stale exterior passed';exception when unique_violation then raise notice 'PASS stale exterior revision denied';end$$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select qa.ok((public.ps_street_details_mine_v1()->>'steward')::boolean,'explicitly managed steward role');
select qa.ok(public.ps_street_details_mine_v1()->'interior'='null'::jsonb,'other owner does not get private revision');
do $$begin perform public.ps_street_set_interior_v1(0,'This is not mine',current_setting('qa.art'),true,current_setting('qa.house2')::uuid,current_setting('qa.room2')::uuid);raise exception 'steward gained house access';exception when unique_violation then raise notice 'PASS even steward is not house owner';end$$;
select qa.ok(not public.ps_street_withdraw_interior_v1(0,current_setting('qa.house2')::uuid,current_setting('qa.room2')::uuid),'other owner cannot withdraw');
select set_config('qa.flowers',public.ps_street_set_landscape_v1('flowers','roses')::text,false);
select qa.ok(public.ps_street_details_mine_v1()->'landscape'->0->>'rev'=current_setting('qa.flowers'),'steward sees zone revision');
select public.ps_street_set_landscape_v1('flowers','wildflowers',current_setting('qa.flowers')::uuid);
do $$begin perform public.ps_street_set_landscape_v1('flowers','sage',current_setting('qa.flowers')::uuid);raise exception 'stale landscape write passed';exception when unique_violation then raise notice 'PASS stale landscape revision denied';end$$;
do $$begin perform public.ps_street_set_landscape_v1('flowers','stone');raise exception 'invalid preset passed';exception when invalid_parameter_value then raise notice 'PASS preset strictly scoped to zone';end$$;
select public.ps_street_set_landscape_v1('paving','brick');
reset role;
set role anon;
select qa.ok(public.ps_street_details_v1()->'interiors'->0->>'title'='Room revised','guest reads published revised room');
select qa.ok(not ((public.ps_street_details_v1()->'interiors'->0) ?| array['rev','owner_id','user_id','email']),'public interior has no private metadata');
select qa.ok(public.ps_street_details_v1()->'landscape'='[{"zone":"flowers","preset":"wildflowers"},{"zone":"paving","preset":"brick"}]'::jsonb,'guest sees updates without revision IDs');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select qa.ok(public.ps_street_withdraw_interior_v1(0,current_setting('qa.house2')::uuid,current_setting('qa.room2')::uuid),'owner may withdraw interior');
select qa.ok(jsonb_array_length(public.ps_street_details_v1()->'interiors')=0,'withdrawn room no longer visible');
select public.ps_street_set_interior_v1(0,'Room which must cascade',current_setting('qa.art'),true,current_setting('qa.house2')::uuid);
select qa.ok(public.ps_street_withdraw_v1(0,current_setting('qa.house2')::uuid),'owner may withdraw exterior');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select public.ps_street_publish_v1(0,'New owner house',current_setting('qa.art'),true);
select qa.ok(jsonb_array_length(public.ps_street_details_v1()->'interiors')=0,'prior room never reappears on reclaimed plot');
