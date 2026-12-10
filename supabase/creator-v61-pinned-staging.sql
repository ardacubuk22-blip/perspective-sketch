-- V61 staging only. Personal pins, seen markers and archive. No public read or external media.
create table public.ps61_post_marks(
 viewer uuid not null references public.ps_creator_profiles(user_id) on delete cascade,
 item uuid not null references public.ps59_items(id) on delete cascade,
 pinned boolean not null default false, seen boolean not null default false, archived boolean not null default false,
 updated_at timestamptz not null default now(), primary key(viewer,item)
);
alter table public.ps61_post_marks enable row level security;
alter table public.ps61_post_marks force row level security;
revoke all on public.ps61_post_marks from public,anon,authenticated;
create index on public.ps61_post_marks(item);
create function public.ps61_posts(p_filter text default 'all') returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps59_actor();
begin
 if p_filter is null or p_filter not in ('all','seen','unseen','mine','pinned','archive') then raise exception 'Invalid filter' using errcode='22023'; end if;
 return coalesce((select jsonb_agg(to_jsonb(q) order by q.pinned desc,q.created_at desc,q.id) from (
 select i.id,i.title,i.body,i.kind,i.created_at,p.handle,p.display_name,i.owner_id=u as mine,
 coalesce(m.pinned,false) as pinned,coalesce(m.seen,false) as seen,coalesce(m.archived,false) as archived
 from public.ps59_items i join public.ps59_public_profiles p on p.user_id=i.owner_id
 left join public.ps61_post_marks m on m.item=i.id and m.viewer=u
 where i.kind in ('post','artwork') and i.state='approved' and public.ps59_visible(u,u) and public.ps59_visible(u,i.owner_id)
 and (case when p_filter='archive' then coalesce(m.archived,false) else not coalesce(m.archived,false) end)
 and (case p_filter when 'seen' then coalesce(m.seen,false) when 'unseen' then not coalesce(m.seen,false) when 'mine' then i.owner_id=u when 'pinned' then coalesce(m.pinned,false) else true end)
 order by coalesce(m.pinned,false) desc,i.created_at desc,i.id limit 50
 )q),'[]'::jsonb);
end $$;
create function public.ps61_mark(p_id uuid,p_action text) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps59_actor();
begin
 if p_action is null or p_action not in ('pin','unpin','seen','unseen','archive','restore') then raise exception 'Invalid action' using errcode='22023';end if;
 perform 1 from public.ps_creator_profiles where user_id=u for update;
 if not public.ps59_visible(u,u) or not exists(select 1 from public.ps59_items i where i.id=p_id and i.kind in ('post','artwork') and i.state='approved' and public.ps59_visible(u,i.owner_id)) then return false;end if;
 if not exists(select 1 from public.ps61_post_marks where viewer=u and item=p_id) and (select count(*) from public.ps61_post_marks where viewer=u)>=1000 then raise exception 'Saved posts limit' using errcode='54000';end if;
 insert into public.ps61_post_marks(viewer,item,pinned,seen,archived) values(u,p_id,p_action='pin',p_action='seen',p_action='archive')
 on conflict(viewer,item) do update set pinned=case when p_action='pin' then true when p_action='unpin' then false else public.ps61_post_marks.pinned end,
 seen=case when p_action='seen' then true when p_action='unseen' then false else public.ps61_post_marks.seen end,
 archived=case when p_action='archive' then true when p_action='restore' then false else public.ps61_post_marks.archived end,updated_at=now();
 return true;
end $$;
revoke all on function public.ps61_posts(text),public.ps61_mark(uuid,text) from public,anon,authenticated;
grant execute on function public.ps61_posts(text),public.ps61_mark(uuid,text) to authenticated;
