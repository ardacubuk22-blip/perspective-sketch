-- Local check for city-chat-v1.sql against a stand-in for Supabase auth. Synthetic data only.
\set ON_ERROR_STOP on
do $$ begin if not exists (select 1 from pg_roles where rolname=$q$anon$q$) then create role anon nologin; end if; if not exists (select 1 from pg_roles where rolname=$q$authenticated$q$) then create role authenticated nologin; end if; end $$;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub','')::uuid $$;
grant usage on schema public to anon, authenticated; grant usage on schema auth to anon, authenticated;
\i supabase/city-chat-v1.sql
create function pg_temp.as_user(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', case when u = 'anon' then '{"role":"anon"}' else json_build_object('sub', u, 'role', 'authenticated')::text end, false); end $$;
create function pg_temp.fails(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
\set A '''00000000-0000-0000-0000-00000000000a'''
\set B '''00000000-0000-0000-0000-00000000000b'''
\set C '''00000000-0000-0000-0000-00000000000c'''
\set D '''00000000-0000-0000-0000-00000000000d'''
\set E '''00000000-0000-0000-0000-00000000000e'''
create temp table t(ok boolean, what text);
grant all on t to anon, authenticated;
-- nobody without a session can send; nobody can read the tables
set role anon; select pg_temp.as_user('anon');
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali','hello')$$), 'no session cannot send';
insert into t select pg_temp.fails($$select * from public.ps_city_chat_v1$$), 'anon cannot read the table';
insert into t select jsonb_array_length(public.ps_city_chat_recent_v1(0)) = 0, 'empty city reads empty';
reset role;
-- an anonymous visitor (signed in with no e-mail) can send
set role authenticated; select pg_temp.as_user(:A);
insert into t select not pg_temp.fails($$select public.ps_city_chat_send_v1('Ali','Hello city')$$), 'visitor can send';
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali','Second at once')$$), 'two messages within 2 s refused';
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali',' ')$$), 'empty message refused';
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali','visit http://spam.example')$$), 'link refused';
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali','write me at a@b.com')$$), 'address refused';
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali','call 0912 345 67 89')$$), 'phone number refused';
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali','heyyyyyyy')$$), 'repeated letters refused';
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali','you are a fuck')$$), 'rude word refused';
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali','ok <b>x</b>')$$), 'markup refused';
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('<img>','nice')$$), 'name with markup refused';
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali', repeat('a', 61))$$), 'over 60 letters refused';
select pg_sleep(2.1);
insert into t select pg_temp.fails($$select public.ps_city_chat_send_v1('Ali','grape essex is fine')$$) = false, 'grape and essex are fine';
reset role;
-- the rest of the messages come from other visitors, paced by the clock: insert older ones directly as the owner
insert into public.ps_city_chat_v1(author, name, body, created_at) select :B, 'Bita', 'hi '||g, now() - interval '1 minute' + (g * interval '1 second') from generate_series(1,25) g;
set role authenticated; select pg_temp.as_user(:A);
insert into t select jsonb_array_length(public.ps_city_chat_recent_v1(0)) = 20, 'arrival shows the newest 20';
insert into t select (public.ps_city_chat_recent_v1(0)->-1->>'body') = 'hi 25', 'newest comes last';
insert into t select jsonb_array_length(public.ps_city_chat_recent_v1((public.ps_city_chat_recent_v1(0)->-1->>'id')::bigint - 3)) = 3, 'after-id returns only newer messages';
insert into t select pg_temp.fails($$select * from public.ps_city_chat_v1$$), 'table still closed';
select (public.ps_city_chat_recent_v1(0)->0->>'id') as bid \gset
-- A reports a visitor's message; the same visitor cannot report their own; three different reporters hide it
insert into t select pg_temp.fails(format('select public.ps_city_chat_report_v1(%s)', :bid)) = false, 'a visitor can report someone else';
select pg_temp.as_user(:B);
insert into t select pg_temp.fails(format('select public.ps_city_chat_report_v1(%s)', :bid)), 'own message cannot be reported';
select pg_temp.as_user(:C);
select public.ps_city_chat_report_v1(:bid::bigint);
select pg_temp.as_user(:D);
select public.ps_city_chat_report_v1(:bid::bigint);
reset role;
insert into t select (select hidden from public.ps_city_chat_v1 where id = :bid::bigint), 'three reports hide the message';
set role authenticated; select pg_temp.as_user(:A);
insert into t select (public.ps_city_chat_recent_v1(0)::text not like '%"id": ' || :bid || '%'), 'hidden message is not shown';
-- your own line can be sent after the pause, and cannot be reported by you
select pg_sleep(2.1);
select (public.ps_city_chat_send_v1('Ali', 'my own line')->>'id') as mine \gset
insert into t select pg_temp.fails(format('select public.ps_city_chat_report_v1(%s)', :mine)), 'own message cannot be reported';
reset role;

select count(*) filter (where ok) as passed, count(*) as total from t;
select what from t where not ok;
