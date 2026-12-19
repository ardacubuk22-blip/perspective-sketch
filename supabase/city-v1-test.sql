-- Local check for city-v1.sql against a stand-in for Supabase auth. Synthetic data only.
\set ON_ERROR_STOP on
do $$ begin if not exists (select 1 from pg_roles where rolname=$q$anon$q$) then create role anon nologin; end if; if not exists (select 1 from pg_roles where rolname=$q$authenticated$q$) then create role authenticated nologin; end if; end $$;
create schema auth;
create table auth.users (id uuid primary key, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub','')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),'')::jsonb,'{}'::jsonb) $$;
grant usage on schema public to anon, authenticated; grant usage on schema auth to anon, authenticated;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a', now()), ('00000000-0000-0000-0000-00000000000b', now()), ('00000000-0000-0000-0000-00000000000c', now()),
  ('00000000-0000-0000-0000-00000000000d', now()), ('00000000-0000-0000-0000-00000000000e', null);
\i supabase/city-v1.sql
\i supabase/city-v1.sql
create function pg_temp.as_user(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', case when u = 'anon' then '{"role":"anon","is_anonymous":true}' else json_build_object('sub', u, 'is_anonymous', false)::text end, false); end $$;
create function pg_temp.fails(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
\set img '''data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ=='''
\set A '''00000000-0000-0000-0000-00000000000a'''
\set B '''00000000-0000-0000-0000-00000000000b'''
\set C '''00000000-0000-0000-0000-00000000000c'''
\set D '''00000000-0000-0000-0000-00000000000d'''
\set E '''00000000-0000-0000-0000-00000000000e'''
create temp table t(ok boolean, what text);
grant all on t to anon, authenticated;
-- anonymous cannot write, and cannot touch tables
set role anon; select pg_temp.as_user('anon');
insert into t select pg_temp.fails($$select public.ps_city_save_studio_v1('{"name":"x","works":[]}'::jsonb,true,true)$$), 'anon cannot save studio';
insert into t select pg_temp.fails($$select * from public.ps_city_studios_v1$$), 'anon cannot read tables';
insert into t select pg_temp.fails($$select public.ps_city_artist_v1()$$), 'artist check is not callable';
insert into t select jsonb_array_length(public.ps_city_list_v1()) = 0, 'list starts empty';
reset role;
-- unconfirmed email cannot write
set role authenticated; select pg_temp.as_user(:E);
insert into t select pg_temp.fails($$select public.ps_city_save_studio_v1('{"name":"x","works":[]}'::jsonb,true,true)$$), 'unconfirmed email refused';
-- artist A: needs studio first, needs both confirmations
select pg_temp.as_user(:A);
insert into t select pg_temp.fails($$select public.ps_city_publish_building_v1('B','{"planes":[{}]}'::jsonb,null,true,true)$$), 'building needs studio';
insert into t select pg_temp.fails($$select public.ps_city_save_studio_v1('{"name":"Arda","works":[]}'::jsonb,false,true)$$), 'adult confirmation required';
insert into t select pg_temp.fails($$select public.ps_city_save_studio_v1('{"name":"Arda","works":[{"title":"t","medium":"Ink","year":"2026","image":"http://evil/x.jpg"}]}'::jsonb,true,true)$$), 'non-jpeg picture refused';
insert into t select pg_temp.fails($$select public.ps_city_save_studio_v1('{"name":"Arda","works":[{"title":"t","medium":"Laser","year":"2026","image":"data:image/jpeg;base64,/9j/4AAQ"}]}'::jsonb,true,true)$$), 'unknown medium refused';
select public.ps_city_save_studio_v1(('{"name":"Arda","craft":"Ink","bio":"Hi","evil":"<script>","works":[{"title":"Dusk","medium":"Ink","year":"2026","image":' || to_json(:img::text) || ',"price":9}]}')::jsonb,true,true);
insert into t select pg_temp.fails($$select public.ps_city_save_studio_v1('{"name":"Arda","works":[]}'::jsonb,true,true)$$), 'rapid second save refused';
insert into t select public.ps_city_publish_building_v1('Home','{"planes":[{"strokes":[]}]}'::jsonb,null,true,true)->>'slot' = '0', 'first building gets slot 0';
insert into t select pg_temp.fails($$select public.ps_city_publish_building_v1('Bad','{"nothing":1}'::jsonb,null,true,true)$$), 'doc without planes refused';
insert into t select pg_temp.fails($$select public.ps_city_publish_building_v1('Other','{"planes":[{}]}'::jsonb,5,true,true)$$), 'cannot take a slot that is not yours';
reset role;
update public.ps_city_buildings_v1 set updated_at = now() - interval '1 minute';
update public.ps_city_studios_v1 set updated_at = now() - interval '1 minute';
set role authenticated; select pg_temp.as_user(:A);
insert into t select public.ps_city_publish_building_v1('Home 2','{"planes":[{}]}'::jsonb,null,true,true)->>'slot' = '1', 'second building gets slot 1';
insert into t select public.ps_city_publish_building_v1('Home 3','{"planes":[{}]}'::jsonb,null,true,true)->>'slot' = '2', 'third building gets slot 2';
insert into t select pg_temp.fails($$select public.ps_city_publish_building_v1('Home 4','{"planes":[{}]}'::jsonb,null,true,true)$$), 'fourth building refused';
reset role;
-- artists B, C, D with studios; D reports
insert into public.ps_city_studios_v1(owner_id, profile) select u, '{"name":"X","craft":"","bio":"","works":[]}' from (values (:B::uuid), (:C::uuid), (:D::uuid)) v(u);
insert into public.ps_city_buildings_v1(owner_id, slot, name, doc) values (:B, 3, 'B house', '{"planes":[{}]}');
create temp table sid as select id from public.ps_city_studios_v1 where owner_id = :A::uuid; grant select on sid to anon, authenticated;
create temp table bid0 as select id from public.ps_city_buildings_v1 where slot = 0; grant select on bid0 to anon;
set role anon; select pg_temp.as_user('anon');
insert into t select jsonb_array_length(public.ps_city_list_v1()) = 4, 'list shows 4 published buildings';
insert into t select (public.ps_city_list_v1()->0) ? 'doc' = false and (public.ps_city_list_v1()->0) ? 'owner_id' = false, 'list does not leak drawing or account id';
insert into t select public.ps_city_studio_v1((select id from sid))->'works'->0->>'title' = 'Dusk', 'anon can open a studio';
insert into t select (public.ps_city_studio_v1((select id from sid))->'works'->0) ? 'price' = false, 'unknown painting keys dropped';
insert into t select (public.ps_city_studio_v1((select id from sid))) ? 'evil' = false, 'unknown studio keys dropped';
reset role;
set role authenticated;
select pg_temp.as_user(:A); insert into t select pg_temp.fails('select public.ps_city_report_v1((select id from sid), ''self'')'), 'cannot report yourself';
select pg_temp.as_user(:B); select public.ps_city_report_v1((select id from sid), 'rude');
select public.ps_city_report_v1((select id from sid), 'rude again');
select pg_temp.as_user(:C); select public.ps_city_report_v1((select id from sid), 'no');
select pg_temp.as_user(:D); insert into t select (public.ps_city_report_v1((select id from sid), 'third'))->>'reports' = '3', 'third distinct reporter counts 3 (repeat reports do not stack)';
reset role;
insert into t select state = 'hidden', 'three reports hide the studio' from public.ps_city_studios_v1 where owner_id = :A::uuid;
insert into t select count(*) = 3, 'and its buildings' from public.ps_city_buildings_v1 where owner_id = :A::uuid and state = 'hidden';
set role anon; select pg_temp.as_user('anon');
insert into t select jsonb_array_length(public.ps_city_list_v1()) = 1, 'hidden work leaves the list';
insert into t select public.ps_city_building_v1((select id from bid0)) is null, 'hidden building cannot be opened';
reset role;
select what, case when ok then 'PASS' else 'FAIL' end as result from t order by 2 desc, 1;
do $$ begin if exists (select 1 from t where not ok) then raise exception 'SOME CHECKS FAILED'; end if; end $$;
