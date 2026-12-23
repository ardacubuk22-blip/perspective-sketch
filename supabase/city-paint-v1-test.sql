-- Local check for city-paint-v1.sql against a stand-in for Supabase auth. Synthetic data only.
\set ON_ERROR_STOP on
do $$ begin if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; end $$;
create schema auth;
create table auth.users (id uuid primary key, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub','')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),'')::jsonb,'{}'::jsonb) $$;
grant usage on schema public, auth to anon, authenticated;
insert into auth.users select ('00000000-0000-0000-0000-00000000000'||x)::uuid, case when x='e' then null else now() end from unnest(array['a','b','c','e','1','2','3','4']) x;
\i supabase/city-v1.sql
\i supabase/city-paint-v1.sql
\i supabase/city-paint-v1.sql
create function pg_temp.u(x text, an boolean default false) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000'||x, 'is_anonymous', an)::text, false) $$;
create function pg_temp.fails(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
create function pg_temp.sv(ops text, nm text default 'Arda') returns text language sql as $$ select format('select public.ps_city_paint_save_v1(%L,%L::jsonb,true,true)', nm, '{"v":1,"ops":'||ops||'}') $$;
create temp table t(n serial, ok boolean, what text); grant all on t, t_n_seq to anon, authenticated;
set role anon; select set_config('request.jwt.claims','{"role":"anon"}',false);
insert into t(ok,what) select jsonb_array_length(public.ps_city_paint_list_v1())=0,'starts empty';
insert into t(ok,what) select pg_temp.fails('select * from public.ps_city_paint_v1'),'table closed';
insert into t(ok,what) select pg_temp.fails(pg_temp.sv('[{"k":"tree","t":1,"c":"#aabbcc"}]')),'anon cannot share';
set role authenticated;
select pg_temp.u('e'); insert into t(ok,what) select pg_temp.fails(pg_temp.sv('[{"k":"tree","t":1,"c":"#aabbcc"}]')),'unconfirmed email refused';
select pg_temp.u('1',true); insert into t(ok,what) select pg_temp.fails(pg_temp.sv('[{"k":"tree","t":1,"c":"#aabbcc"}]')),'anonymous session refused';
select pg_temp.u('a');
insert into t(ok,what) select pg_temp.fails(pg_temp.sv(o)), 'refused: '||o from unnest(array['[]','[{"k":"tree","t":1,"c":"red"}]','[{"k":"tree","t":"1; drop","c":"#aabbcc"}]','[{"k":"virus","c":"#aabbcc","w":1,"p":[1,2]}]','[{"k":"brush","c":"#aabbcc","w":1,"p":[1,2,3]}]','[{"k":"brush","c":"#aabbcc","w":1,"p":[1,"x"]}]','[{"k":"brush","c":"#aabbcc","w":1,"p":[1,99999]}]','[{"k":"brush","c":"#aabbcc","w":99,"p":[1,2]}]','[{"k":"eraser","c":"#aabbcc","w":1,"p":[1,2]}]','[{"k":"fill","c":"#aabbcc","p":[1,2,3,4]}]','[{"k":"brush","c":"#aabbcc","w":1,"p":[1,2],"s":"x"}]','"x"']) o;
insert into t(ok,what) select pg_temp.fails(pg_temp.sv('[{"k":"tree","t":1,"c":"#aabbcc"}]',n)),'name refused: '||n from unnest(array['','www.x.com','<b>','call 05551234567','a@b']) n;
insert into t(ok,what) select pg_temp.fails($$select public.ps_city_paint_save_v1('Arda','{"ops":[{"k":"tree","t":1,"c":"#aabbcc"}]}'::jsonb,false,true)$$),'adult confirmation required';
select public.ps_city_paint_save_v1('Arda','{"v":1,"evil":"<x>","ops":[{"k":"brush","c":"#aabbcc","w":0.28,"p":[1,2,30,40],"evil":1,"g":4},{"k":"fill","c":"#ffffff","p":[0,-5,780,1400],"s":[0,4150]},{"k":"eraser","c":"","w":0.5,"p":[1,2],"s":null},{"k":"dab","t":3,"c":"#aabbcc","w":0.3,"p":[500,500]},{"k":"tree","t":580,"c":""}]}'::jsonb,true,true);
insert into t(ok,what) select pg_temp.fails(pg_temp.sv('[{"k":"tree","t":1,"c":"#aabbcc"}]')),'too fast refused';
insert into t(ok,what) select public.ps_city_paint_mine_v1()->>'name'='Arda','mine';
set role anon;
insert into t(ok,what) select jsonb_array_length(public.ps_city_paint_list_v1())=1 and public.ps_city_paint_list_v1()::text !~ 'owner','everyone sees the list, no account ids';
insert into t(ok,what) select d::text !~ 'evil' and d#>>'{ops,0,g}' is null and jsonb_array_length(d->'ops')=5 and d#>'{ops,1,s}'='[0,4150]' and d#>>'{ops,3,t}'='3','cleaned copy' from (select public.ps_city_paint_get_v1((public.ps_city_paint_list_v1()->0->>'id')::uuid) d) x;
insert into t(ok,what) select pg_temp.fails('select public.ps_city_paint_numbers_v1(''[1]'',1,2)'),'helper closed';
set role authenticated;
create function pg_temp.rep() returns text language sql as $$ select format('select public.ps_city_paint_report_v1(%L)', (select id from (select (public.ps_city_paint_list_v1()->0->>'id') id) x)) $$;
insert into t(ok,what) select pg_temp.fails(pg_temp.rep()),'cannot report your own';
select pg_temp.u('b'); select pg_temp.rep() \gexec
insert into t(ok,what) select public.ps_city_paint_remove_v1()->>'removed'='0','cannot remove another''s';
select pg_temp.rep() \gexec
insert into t(ok,what) select jsonb_array_length(public.ps_city_paint_list_v1())=1,'same artist twice counts once';
select pg_temp.u('1',true); select pg_temp.rep() \gexec
insert into t(ok,what) select jsonb_array_length(public.ps_city_paint_list_v1())=1,'one artist and one visitor do not hide it';
select pg_temp.u('c'); select pg_temp.rep() \gexec
insert into t(ok,what) select jsonb_array_length(public.ps_city_paint_list_v1())=0,'two artists hide it';
reset role; update public.ps_city_paint_v1 set updated_at = now() - interval '1 minute'; set role authenticated; select pg_temp.u('a');
insert into t(ok,what) select public.ps_city_paint_save_v1('Arda','{"ops":[{"k":"tree","t":1,"c":"#aabbcc"}]}'::jsonb,true,true)->>'state'='hidden','saving again does not bring it back';
insert into t(ok,what) select public.ps_city_paint_remove_v1()->>'removed'='0','a hidden one stays on file';
reset role; delete from public.ps_city_paint_reports_v1; update public.ps_city_paint_v1 set state='published', reports=0, updated_at = now() - interval '31 days'; set role anon;
insert into t(ok,what) select jsonb_array_length(public.ps_city_paint_list_v1())=0,'gone after 30 days';
reset role; update public.ps_city_paint_v1 set updated_at = now(); set role authenticated; select pg_temp.u('a');
insert into t(ok,what) select public.ps_city_paint_remove_v1()->>'removed'='1','the artist takes it down';
reset role; select what from t where not ok; select count(*) filter (where ok) as passed, count(*) as total from t;
do $$ begin if exists (select 1 from t where not ok) then raise exception 'some checks failed'; end if; end $$;
