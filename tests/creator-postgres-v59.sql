-- Disposable PostgreSQL 16 fixture only. Never apply to Supabase production.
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
('00000000-0000-0000-0000-000000000003',null,false),
('00000000-0000-0000-0000-000000000004',now(),true);
set role ps_test_migrator;
\i /qa/creator-v58-staging.sql
\i /qa/creator-v59-staging.sql
reset role;
create schema qa;
create function qa.ok(v boolean,label text) returns void language plpgsql as $$begin if v is distinct from true then raise exception 'FAIL %',label; end if; raise notice 'PASS %',label;end$$;
grant usage on schema qa to anon,authenticated;
grant execute on function qa.ok(boolean,text) to anon,authenticated;
set role anon;
select qa.ok(not has_function_privilege(current_user,'public.ps59_mine()','execute'),'anonymous cannot call creator RPC');
select qa.ok(not has_table_privilege(current_user,'public.ps59_items','SELECT'),'anonymous cannot read items');
reset role;
set role authenticated;
select qa.ok(not has_table_privilege(current_user,'public.ps_creator_profiles','SELECT'),'direct profile read denied');
select qa.ok(not has_table_privilege(current_user,'public.ps59_items','INSERT'),'direct item insert denied');
select qa.ok(not has_function_privilege(current_user,'public.ps59_visible(uuid,uuid)','execute'),'private helper denied');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
do $$begin perform public.ps_creator_me(); raise exception 'unverified unexpectedly admitted';exception when insufficient_privilege then raise notice 'PASS unverified email denied';end$$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
do $$begin perform public.ps_creator_me(); raise exception 'anonymous unexpectedly admitted';exception when insufficient_privilege then raise notice 'PASS anonymous-auth user denied';end$$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$begin perform public.ps_creator_save('alpha','Alpha','','',null,false); raise exception 'adult attestation bypass';exception when insufficient_privilege then raise notice 'PASS adult attestation required';end$$;
select qa.ok(public.ps_creator_save('alpha','Alpha','','',null,true)->>'handle'='alpha','first artist own profile');
select qa.ok(public.ps59_public(true)='pending','publish requires moderation');
select public.ps59_add('post','A private draft','private',false);
select public.ps59_add('post','A approved post','public test',true);
select public.ps59_add('story','A expired story','expired',true);
select qa.ok(jsonb_array_length(public.ps59_mine()->'items')=3,'own drafts visible');
do $$begin perform public.ps59_add('listing','Not for sale','',true); raise exception 'listing publish bypass';exception when insufficient_privilege then raise notice 'PASS commerce cannot publish';end$$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select qa.ok(public.ps_creator_me() is null,'other account cannot read first profile');
select qa.ok(public.ps_creator_save('bravo','Bravo','','',null,true)->>'handle'='bravo','second artist own profile');
select qa.ok(jsonb_array_length(public.ps59_mine()->'items')=0,'other account cannot read drafts');
select qa.ok(public.ps59_feed(false)='[]'::jsonb,'pending profile sees no feed');
select qa.ok(public.ps59_public(true)='pending','second moderation request');
reset role;
update public.ps59_public_profiles set state='approved';
update public.ps59_items set state='approved',id='10000000-0000-0000-0000-000000000001' where title='A approved post';
update public.ps59_items set state='approved',expires_at=now()-interval '1 hour' where title='A expired story';
set role authenticated;
select qa.ok(jsonb_array_length(public.ps59_feed(false))=1,'only approved unexpired item in feed');
select qa.ok(public.ps59_feed(false)->0->>'title'='A approved post','private draft and expired story excluded');
select qa.ok(public.ps59_remove('10000000-0000-0000-0000-000000000001')=false,'other user cannot delete post');
select qa.ok(public.ps59_report('10000000-0000-0000-0000-000000000001','rights'),'report visible item');
select qa.ok(public.ps59_relation('alpha','follow'),'follow approved artist');
select qa.ok(jsonb_array_length(public.ps59_feed(true))=1,'following feed');
select qa.ok(public.ps59_relation('alpha','block'),'block artist');
select qa.ok(public.ps59_feed(false)='[]'::jsonb,'block hides feed');
select qa.ok(public.ps59_relation('alpha','follow')=false,'block prevents follow');
select qa.ok(public.ps59_relation('alpha','unblock'),'unblock');
select qa.ok(public.ps59_feed(true)='[]'::jsonb,'block removed follow');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select qa.ok(public.ps59_public(false)='hidden','owner hides profile');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select qa.ok(public.ps59_feed(false)='[]'::jsonb,'hidden profile excluded');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select qa.ok(public.ps_creator_delete_profile(),'owner can delete profile');
reset role;
select qa.ok(not exists(select 1 from public.ps59_items where owner_id='00000000-0000-0000-0000-000000000001'),'profile deletion cascades items');
select qa.ok(not exists(select 1 from public.ps59_public_profiles where user_id='00000000-0000-0000-0000-000000000001'),'profile deletion cascades public snapshot');
select 'PostgreSQL synthetic-role integration checks complete' as result;
