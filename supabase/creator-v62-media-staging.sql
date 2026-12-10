-- V62: staging only, bounded private JPEG previews, no public image endpoints.
create table public.ps62_artwork_media(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.ps_creator_profiles(user_id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 80),
 medium text not null default '' check(char_length(medium)<=80),
 jpeg text not null check(char_length(jpeg)<=450000),
 created_at timestamptz not null default now()
);
alter table public.ps62_artwork_media enable row level security;
alter table public.ps62_artwork_media force row level security;
revoke all on public.ps62_artwork_media from public,anon,authenticated;
create index on public.ps62_artwork_media(owner_id,created_at desc);
create function public.ps62_add(p_title text,p_medium text,p_jpeg text,p_own boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps59_actor(); b bytea; i uuid;
begin
 if p_own is distinct from true then raise exception 'Artwork ownership confirmation required' using errcode='42501';end if;
 if p_title is null or char_length(btrim(p_title)) not between 1 and 80 or p_medium is null or char_length(p_medium)>80 or p_jpeg is null or char_length(p_jpeg)>450000 or p_jpeg !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$' then raise exception 'Invalid artwork preview' using errcode='22023';end if;
 b:=decode(substr(p_jpeg,24),'base64');
 if octet_length(b)<4 or substring(b from 1 for 2)<>decode('ffd8','hex') or substring(b from octet_length(b)-1 for 2)<>decode('ffd9','hex') then raise exception 'Invalid JPEG markers' using errcode='22023';end if;
 perform 1 from public.ps_creator_profiles where user_id=u for update;
 if (select count(*) from public.ps62_artwork_media where owner_id=u)>=20 then raise exception 'Private preview limit' using errcode='54000';end if;
 insert into public.ps62_artwork_media(owner_id,title,medium,jpeg) values(u,btrim(p_title),p_medium,p_jpeg) returning id into i;
 return i;
end $$;
create function public.ps62_list() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps59_actor();
begin return coalesce((select jsonb_agg(to_jsonb(q) order by q.created_at desc,q.id) from (select id,title,medium,created_at from public.ps62_artwork_media where owner_id=u order by created_at desc,id limit 20)q),'[]'::jsonb);end $$;
create function public.ps62_view(p_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps59_actor(); img text;
begin select jpeg into img from public.ps62_artwork_media where owner_id=u and id=p_id;return img;end $$;
create function public.ps62_delete(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ps59_actor();
begin delete from public.ps62_artwork_media where owner_id=u and id=p_id;return found;end $$;
revoke all on function public.ps62_add(text,text,text,boolean),public.ps62_list(),public.ps62_view(uuid),public.ps62_delete(uuid) from public,anon,authenticated;
grant execute on function public.ps62_add(text,text,text,boolean),public.ps62_list(),public.ps62_view(uuid),public.ps62_delete(uuid) to authenticated;
