-- Artist City chat, v1: messages are checked and stored on the server, then read by everyone in the city.
-- Run ONCE in the Supabase SQL Editor of the main project, after city-v1.sql. It adds new tables and functions only.
-- Rules:
--   * anyone in the city may send, including anonymous visitors (anonymous sign-in is on); one message every 2 seconds, 30 per 10 minutes
--   * the server refuses links, e-mail addresses, phone-like numbers, shouting, repeated letters and rude words
--   * messages are kept for one day
--   * three different people reporting a message hides it
-- To hide a message yourself (SQL Editor):  update public.ps_city_chat_v1 set hidden = true where id = 123;
begin;

create table if not exists public.ps_city_chat_v1 (
  id bigint generated always as identity primary key,
  author uuid not null,                                   -- the sender's account (never shown to visitors)
  name text not null check (char_length(name) between 1 and 30),
  body text not null check (char_length(body) between 1 and 60),
  fig text check (fig is null or fig ~ '^[a-z0-9]{6,12}$'),   -- the little figure that said it, if any
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists ps_city_chat_created_v1 on public.ps_city_chat_v1(created_at);
create table if not exists public.ps_city_chat_reports_v1 (
  chat_id bigint not null references public.ps_city_chat_v1(id) on delete cascade,
  reporter uuid not null,
  primary key (chat_id, reporter)
);
alter table public.ps_city_chat_v1 enable row level security;
alter table public.ps_city_chat_reports_v1 enable row level security;
revoke all on public.ps_city_chat_v1, public.ps_city_chat_reports_v1 from public, anon, authenticated;

create or replace function public.ps_city_chat_send_v1(p_name text, p_body text, p_fig text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); nm text := btrim(coalesce(p_name, '')); body text := btrim(coalesce(p_body, '')); sq text; wd text; r record; newid bigint;
begin
  if uid is null then raise exception 'Sign in first'; end if;
  if nm = '' or char_length(nm) > 30 or nm ~ '[[:cntrl:]<>]' then raise exception 'Invalid name'; end if;
  if char_length(body) < 1 or char_length(body) > 60 then raise exception 'Write a message first'; end if;
  if body ~ '[[:cntrl:]<>]' then raise exception 'Messages cannot have links, numbers or rude words'; end if;
  if body ~* '(https?:|www\.|t\.me|@|\.(com|net|org|info|xyz|ir|tk|ru|co|me|io|app|site|online|shop|biz)([^[:alpha:]]|$))' then raise exception 'Messages cannot have links, numbers or rude words'; end if;
  if length(regexp_replace(body, '[^0-9]', '', 'g')) >= 7 then raise exception 'Messages cannot have links, numbers or rude words'; end if;
  if body ~ '(.)\1{5,}' then raise exception 'Messages cannot have links, numbers or rude words'; end if;
  -- rude words: squashed (spaces and marks removed) for long words; whole words only for short ones
  sq := lower(regexp_replace(body, '[^a-z\u00c0-\u024f\u0600-\u06ff]', '', 'g'));
  if sq ~ 'fuck|shit|bitch|cunt|pussy|asshole|bastard|slut|whore|nigg|fagg|retard|nazi|porn|orospu|siktir|yarrak|gotveren|sikik|amcik|kahpe|کسکش|حرامزاده|جنده|گاییدن|گایید|پفیوز' then raise exception 'Messages cannot have links, numbers or rude words'; end if;
  wd := ' ' || regexp_replace(lower(body), '[^a-z0-9\u00c0-\u024f\u0600-\u06ff]+', ' ', 'g') || ' ';
  if wd ~ ' (dick|rape|sex|nude|nudes|amk|ibne|piç|کیر|کون|کص) ' then raise exception 'Messages cannot have links, numbers or rude words'; end if;
  if p_fig is not null and p_fig !~ '^[a-z0-9]{6,12}$' then p_fig := null; end if;
  -- pace: one message every two seconds, and at most 30 in ten minutes
  select max(created_at) as last, count(*) filter (where created_at > now() - interval '10 minutes') as recent into r
    from public.ps_city_chat_v1 where author = uid and created_at > now() - interval '10 minutes';
  if r.last is not null and r.last > now() - interval '2 seconds' then raise exception 'Please wait a moment'; end if;
  if r.recent >= 30 then raise exception 'Too many messages. Take a short break.'; end if;
  delete from public.ps_city_chat_v1 where created_at < now() - interval '1 day';
  insert into public.ps_city_chat_v1(author, name, body, fig) values (uid, nm, body, p_fig) returning id into newid;
  return jsonb_build_object('id', newid);
end $$;

create or replace function public.ps_city_chat_report_v1(p_id bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n int; own uuid;
begin
  if uid is null then raise exception 'Sign in first'; end if;
  select author into own from public.ps_city_chat_v1 where id = p_id and not hidden;
  if own is null or own = uid then raise exception 'Nothing to report'; end if;
  insert into public.ps_city_chat_reports_v1(chat_id, reporter) values (p_id, uid) on conflict do nothing;
  select count(*) into n from public.ps_city_chat_reports_v1 where chat_id = p_id;
  if n >= 3 then update public.ps_city_chat_v1 set hidden = true where id = p_id; end if;
  return jsonb_build_object('reports', n);
end $$;

-- the newest messages when a visitor arrives (after = 0), then only the ones after the last one they have seen
create or replace function public.ps_city_chat_recent_v1(p_after bigint default 0)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x order by x.id), '[]'::jsonb) from (
    select id, name, body, fig from public.ps_city_chat_v1
    where not hidden and created_at > now() - interval '1 day'
      and (coalesce(p_after, 0) = 0 or id > p_after)
    order by id desc limit case when coalesce(p_after, 0) = 0 then 20 else 40 end
  ) x
$$;

revoke all on function public.ps_city_chat_send_v1(text, text, text), public.ps_city_chat_report_v1(bigint), public.ps_city_chat_recent_v1(bigint) from public, anon, authenticated;
grant execute on function public.ps_city_chat_send_v1(text, text, text), public.ps_city_chat_report_v1(bigint) to authenticated;
grant execute on function public.ps_city_chat_recent_v1(bigint) to anon, authenticated;
commit;
