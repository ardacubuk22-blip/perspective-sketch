-- ISOLATED STAGING ONLY. Schema contract of the deployed Artist Network, no users/art copied.
begin;
create schema ps_artists;
revoke all on schema ps_artists from public,anon;
grant usage on schema ps_artists to authenticated;
create table ps_artists.members (
 uid uuid primary key references auth.users(id) on delete cascade,
 handle text not null unique check (handle ~ '^[a-z][a-z0-9_]{2,22}$' and handle not in ('admin','moderator','support','perspective','perspectivesketch','official')),
 adult_attested_at timestamptz not null default now(),last_submission timestamptz
);
create table ps_artists.art (
 id uuid primary key default gen_random_uuid(),owner uuid not null references ps_artists.members(uid) on delete cascade,
 title text not null check(length(title) between 1 and 64),jpeg text not null check(octet_length(jpeg) between 100 and 360000 and left(jpeg,4)='/9j/' and jpeg !~ '[^a-zA-Z0-9+/=]'),
 state text not null default 'pending' check(state in ('pending','approved','rejected')),created timestamptz not null default now(),reviewed timestamptz
);
create table ps_artists.edges(actor uuid not null references ps_artists.members(uid) on delete cascade,target uuid not null references ps_artists.members(uid) on delete cascade,blocked boolean not null,primary key(actor,target),check(actor<>target));
create table ps_artists.flags(reporter uuid not null references ps_artists.members(uid) on delete cascade,work uuid not null references ps_artists.art(id) on delete cascade,primary key(reporter,work));
alter table ps_artists.members enable row level security;alter table ps_artists.art enable row level security;alter table ps_artists.edges enable row level security;alter table ps_artists.flags enable row level security;
revoke all on all tables in schema ps_artists from public,anon,authenticated;
-- Staging test reviewer only. The existing production is_reviewer() is never modified.
create function public.is_reviewer() returns boolean language sql stable set search_path='' as $$select coalesce(auth.jwt()->'app_metadata'->>'stage_reviewer','false')='true' and coalesce(auth.jwt()->>'is_anonymous','false')='false'$$;
revoke all on function public.is_reviewer() from public,anon,authenticated;
grant execute on function public.is_reviewer() to authenticated;
commit;
