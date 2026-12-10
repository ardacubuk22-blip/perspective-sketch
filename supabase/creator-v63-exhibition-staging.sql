-- V63 staging-only exhibition review. No anonymous gallery, no payment.
create schema if not exists ps63_private;
revoke all on schema ps63_private from public,anon,authenticated;
grant usage on schema ps63_private to authenticated;
create table public.ps63_exhibition (
 artwork_id uuid primary key references public.ps62_artwork_media(id) on delete cascade,
 state text not null check(state in ('pending','approved','hidden')) default 'pending',
 submitted_at timestamptz not null default now()
);
alter table public.ps63_exhibition enable row level security;
alter table public.ps63_exhibition force row level security;
revoke all on public.ps63_exhibition from public,anon,authenticated;
create function ps63_private.request_review(p_id uuid,p_publish boolean) returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps59_actor();
begin
 if not exists(select 1 from public.ps62_artwork_media where id=p_id and owner_id=u) then raise exception 'Artwork unavailable' using errcode='42501';end if;
 if p_publish is true then
  if not public.ps59_visible(u,u) then raise exception 'Approved artist profile required' using errcode='42501';end if;
  insert into public.ps63_exhibition(artwork_id,state) values(p_id,'pending') on conflict(artwork_id) do update set state='pending',submitted_at=now();
  return 'pending';
 end if;
 update public.ps63_exhibition set state='hidden' where artwork_id=p_id;
 return 'hidden';
end $$;
create function ps63_private.mine() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps59_actor();
begin return coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc,t.id) from (
 select a.id,a.title,a.medium,a.created_at,coalesce(e.state,'private') as visibility
 from public.ps62_artwork_media a left join public.ps63_exhibition e on e.artwork_id=a.id
 where a.owner_id=u order by a.created_at desc,a.id limit 20)t),'[]'::jsonb);end $$;
create function ps63_private.explore(p_handle text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps59_actor();
begin
 if p_handle is not null and p_handle !~ '^[a-z][a-z0-9_]{2,23}$' then raise exception 'Invalid handle' using errcode='22023';end if;
 if not public.ps59_visible(u,u) then return '[]'::jsonb;end if;
 return coalesce((select jsonb_agg(to_jsonb(t) order by t.submitted_at desc,t.id) from (
 select a.id,a.title,a.medium,p.handle,p.display_name,e.submitted_at
 from public.ps63_exhibition e join public.ps62_artwork_media a on a.id=e.artwork_id join public.ps59_public_profiles p on p.user_id=a.owner_id
 where e.state='approved' and public.ps59_visible(u,a.owner_id) and (p_handle is null or p.handle=p_handle)
 order by e.submitted_at desc,a.id limit 30)t),'[]'::jsonb);
end $$;
create function ps63_private.view_art(p_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps59_actor();img text;
begin
 if not public.ps59_visible(u,u) then return null;end if;
 select a.jpeg into img from public.ps63_exhibition e join public.ps62_artwork_media a on a.id=e.artwork_id
 where e.artwork_id=p_id and e.state='approved' and public.ps59_visible(u,a.owner_id);
 return img;
end $$;
create function public.ps63_request(p_id uuid,p_publish boolean) returns text language sql security invoker set search_path='' as $$select ps63_private.request_review(p_id,p_publish)$$;
create function public.ps63_mine() returns jsonb language sql security invoker set search_path='' as $$select ps63_private.mine()$$;
create function public.ps63_explore(p_handle text default null) returns jsonb language sql security invoker set search_path='' as $$select ps63_private.explore(p_handle)$$;
create function public.ps63_view(p_id uuid) returns text language sql security invoker set search_path='' as $$select ps63_private.view_art(p_id)$$;
revoke all on function ps63_private.request_review(uuid,boolean),ps63_private.mine(),ps63_private.explore(text),ps63_private.view_art(uuid) from public,anon,authenticated;
grant execute on function ps63_private.request_review(uuid,boolean),ps63_private.mine(),ps63_private.explore(text),ps63_private.view_art(uuid) to authenticated;
revoke all on function public.ps63_request(uuid,boolean),public.ps63_mine(),public.ps63_explore(text),public.ps63_view(uuid) from public,anon,authenticated;
grant execute on function public.ps63_request(uuid,boolean),public.ps63_mine(),public.ps63_explore(text),public.ps63_view(uuid) to authenticated;
-- Moderator approval intentionally unavailable to clients; private previews cannot be modified in place.
