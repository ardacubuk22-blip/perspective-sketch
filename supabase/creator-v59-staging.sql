-- V59: disposable staging ONLY, after V58. No real user data or payments.
begin;
create table public.ps59_public_profiles (
 user_id uuid primary key references public.ps_creator_profiles(user_id) on delete cascade,
 handle text not null unique, display_name text not null, bio text not null, specialty text not null,
 state text not null default 'pending' check(state in ('pending','approved','hidden')),
 submitted_at timestamptz not null default now()
);
create table public.ps59_items (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.ps_creator_profiles(user_id) on delete cascade,
 kind text not null check(kind in ('artwork','post','story','class','listing','promotion')),
 title text not null check(char_length(btrim(title)) between 1 and 80),
 body text not null check(char_length(body)<=1500),
 state text not null default 'draft' check(state in ('draft','pending','approved','hidden')),
 created_at timestamptz not null default now(),
 expires_at timestamptz,
 check((kind='story' and expires_at is not null) or (kind<>'story' and expires_at is null)),
 check(kind in ('artwork','post','story') or state='draft')
);
create table public.ps59_follows (
 follower uuid references public.ps_creator_profiles(user_id) on delete cascade,
 target uuid references public.ps_creator_profiles(user_id) on delete cascade,
 primary key(follower,target),check(follower<>target)
);
create table public.ps59_blocks (
 blocker uuid references public.ps_creator_profiles(user_id) on delete cascade,
 target uuid references public.ps_creator_profiles(user_id) on delete cascade,
 primary key(blocker,target),check(blocker<>target)
);
create table public.ps59_reports (
 reporter uuid references public.ps_creator_profiles(user_id) on delete cascade,
 item_id uuid references public.ps59_items(id) on delete cascade,
 reason text not null check(reason in ('spam','rights','abuse','other')),
 created_at timestamptz not null default now(),
 primary key(reporter,item_id)
);
alter table public.ps59_public_profiles enable row level security;
alter table public.ps59_items enable row level security;
alter table public.ps59_follows enable row level security;
alter table public.ps59_blocks enable row level security;
alter table public.ps59_reports enable row level security;
alter table public.ps59_public_profiles force row level security;
alter table public.ps59_items force row level security;
alter table public.ps59_follows force row level security;
alter table public.ps59_blocks force row level security;
alter table public.ps59_reports force row level security;
revoke all on public.ps59_public_profiles,public.ps59_items,public.ps59_follows,public.ps59_blocks,public.ps59_reports from public,anon,authenticated;
create index on public.ps59_items(owner_id,created_at desc);
create index on public.ps59_items(state,created_at desc);
create index on public.ps59_follows(target);
create index on public.ps59_blocks(target);
-- Verified creator with a persisted adult-attested profile; attestation is not age verification.
create function public.ps59_actor() returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps_creator_verified();
begin
 if not exists(select 1 from public.ps_creator_profiles where user_id=u and adult_attested) then
  raise exception 'Creator profile required' using errcode='42501';
 end if;
 return u;
end $$;
create function public.ps59_public(p_publish boolean) returns text language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps59_actor(); p public.ps_creator_profiles;
begin
 select * into p from public.ps_creator_profiles where user_id=u for update;
 if p_publish is true then
  insert into public.ps59_public_profiles(user_id,handle,display_name,bio,specialty,state)
  values(u,p.handle,p.display_name,p.bio,p.specialty,'pending')
  on conflict(user_id) do update set handle=excluded.handle,display_name=excluded.display_name,bio=excluded.bio,specialty=excluded.specialty,state='pending',submitted_at=now();
  return 'pending';
 end if;
 update public.ps59_public_profiles set state='hidden' where user_id=u;
 return 'hidden';
end $$;
create function public.ps59_add(p_kind text,p_title text,p_body text,p_submit boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps59_actor(); i uuid;
begin
 perform 1 from public.ps_creator_profiles where user_id=u for update;
 if p_kind is null or p_kind not in ('artwork','post','story','class','listing','promotion') or p_title is null or char_length(btrim(p_title)) not between 1 and 80 or p_body is null or char_length(p_body)>1500 then raise exception 'Invalid draft' using errcode='22023'; end if;
 if p_submit is true and p_kind not in ('artwork','post','story') then raise exception 'Commerce and teaching are draft only' using errcode='42501'; end if;
 if (select count(*) from public.ps59_items where owner_id=u)>=100 or (select count(*) from public.ps59_items where owner_id=u and created_at>now()-interval '1 minute')>=5 then raise exception 'Draft limit' using errcode='54000'; end if;
 insert into public.ps59_items(owner_id,kind,title,body,state,expires_at) values(u,p_kind,btrim(p_title),p_body,case when p_submit is true then 'pending' else 'draft' end,case when p_kind='story' then now()+interval '24 hours' end) returning id into i;
 return i;
end $$;
create function public.ps59_remove(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps59_actor();
begin
 delete from public.ps59_items where id=p_id and owner_id=u;
 return found;
end $$;
create function public.ps59_mine() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps59_actor();
begin
 return jsonb_build_object('visibility',coalesce((select state from public.ps59_public_profiles where user_id=u),'private'),
 'items',coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc) from (select id,kind,title,body,state,created_at,expires_at from public.ps59_items where owner_id=u order by created_at desc limit 100)t),'[]'::jsonb));
end $$;
create function public.ps59_visible(p_actor uuid,p_target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ps59_public_profiles p join public.ps_creator_profiles c on c.user_id=p.user_id and c.handle=p.handle where p.user_id=p_target and p.state='approved')
 and not exists(select 1 from public.ps59_blocks b where (b.blocker=p_actor and b.target=p_target) or (b.blocker=p_target and b.target=p_actor))
$$;
create function public.ps59_feed(p_following boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps59_actor();
begin
 if not public.ps59_visible(u,u) then return '[]'::jsonb; end if;
 return coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc) from (
 select i.id,i.kind,i.title,i.body,i.created_at,i.expires_at,p.handle,p.display_name,
 exists(select 1 from public.ps59_follows f where f.follower=u and f.target=i.owner_id) as following
 from public.ps59_items i join public.ps59_public_profiles p on p.user_id=i.owner_id
 where i.state='approved' and public.ps59_visible(u,i.owner_id)
 and (i.expires_at is null or i.expires_at>now())
 and (p_following is not true or exists(select 1 from public.ps59_follows f where f.follower=u and f.target=i.owner_id))
 order by i.created_at desc,i.id limit 30)t),'[]'::jsonb);
end $$;
create function public.ps59_relation(p_handle text,p_action text) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps59_actor(); v uuid;
begin
 select user_id into v from public.ps59_public_profiles where handle=p_handle;
 if v is null or v=u then return false; end if;
 if p_action='unfollow' then delete from public.ps59_follows where follower=u and target=v; return true; end if;
 if p_action='unblock' then delete from public.ps59_blocks where blocker=u and target=v; return true; end if;
 if p_action='block' then
  insert into public.ps59_blocks values(u,v) on conflict do nothing;
  delete from public.ps59_follows where (follower=u and target=v) or (follower=v and target=u);
  return true;
 end if;
 if p_action='follow' and public.ps59_visible(u,u) and public.ps59_visible(u,v) then
  insert into public.ps59_follows values(u,v) on conflict do nothing; return true;
 end if;
 return false;
end $$;
create function public.ps59_report(p_id uuid,p_reason text) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps59_actor();
begin
 if not public.ps59_visible(u,u) or not exists(select 1 from public.ps59_items i where i.id=p_id and i.owner_id<>u and i.state='approved' and (i.expires_at is null or i.expires_at>now()) and public.ps59_visible(u,i.owner_id)) then return false; end if;
 insert into public.ps59_reports(reporter,item_id,reason) values(u,p_id,p_reason) on conflict do nothing;
 return true;
end $$;
revoke all on function public.ps59_actor(),public.ps59_visible(uuid,uuid),public.ps59_public(boolean),public.ps59_add(text,text,text,boolean),public.ps59_remove(uuid),public.ps59_mine(),public.ps59_feed(boolean),public.ps59_relation(text,text),public.ps59_report(uuid,text) from public,anon,authenticated;
grant execute on function public.ps59_public(boolean),public.ps59_add(text,text,text,boolean),public.ps59_remove(uuid),public.ps59_mine(),public.ps59_feed(boolean),public.ps59_relation(text,text),public.ps59_report(uuid,text) to authenticated;
-- No browser moderation privilege. Approved states require a separately reviewed moderator workflow.
-- Story visibility expires server-side; physical cleanup and account deletion are separate gates.
commit;
