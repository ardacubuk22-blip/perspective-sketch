-- V58: private creator accounts/profile foundation. Apply ONLY to disposable Supabase staging.
-- No public read policy, no social features, no payment, no service-role key in browser.
begin;
create table if not exists public.ps_creator_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z][a-z0-9_]{2,23}$'),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  bio text not null default '' check (char_length(bio)<=500),
  specialty text not null default '' check (char_length(specialty)<=80),
  portrait text check (portrait is null or (char_length(portrait)<=450000 and portrait ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$')),
  adult_attested boolean not null check(adult_attested),
  updated_at timestamptz not null default now()
);
alter table public.ps_creator_profiles enable row level security;
alter table public.ps_creator_profiles force row level security;
revoke all on public.ps_creator_profiles from public,anon,authenticated;
-- Own verified account only; user_id derived server-side, never passed by client.
create or replace function public.ps_creator_verified()
returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid := auth.uid();
begin
 if u is null or not exists(select 1 from auth.users a where a.id=u and a.email_confirmed_at is not null and coalesce(a.is_anonymous,false)=false) then
   raise exception 'Verified email account required' using errcode='42501';
 end if;
 return u;
end $$;
revoke all on function public.ps_creator_verified() from public,anon,authenticated;

create or replace function public.ps_creator_me()
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps_creator_verified(); p public.ps_creator_profiles;
begin
 select * into p from public.ps_creator_profiles where user_id=u;
 if not found then return null; end if;
 return jsonb_build_object('handle',p.handle,'display_name',p.display_name,'bio',p.bio,'specialty',p.specialty,'portrait',p.portrait,'visibility','private');
end $$;

create or replace function public.ps_creator_save(p_handle text,p_name text,p_bio text,p_specialty text,p_portrait text,p_adult boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps_creator_verified();
begin
 if p_adult is distinct from true then raise exception 'Adult attestation required' using errcode='42501'; end if;
 if p_handle is null or p_handle !~ '^[a-z][a-z0-9_]{2,23}$' or p_handle in ('admin','support','moderator','perspective','dilara') then raise exception 'Invalid handle' using errcode='22023'; end if;
 if p_name is null or char_length(btrim(p_name)) not between 1 and 80 or p_bio is null or char_length(p_bio)>500 or p_specialty is null or char_length(p_specialty)>80 then raise exception 'Invalid profile' using errcode='22023'; end if;
 if p_portrait is not null and (char_length(p_portrait)>450000 or p_portrait !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$') then raise exception 'Invalid portrait' using errcode='22023'; end if;
 insert into public.ps_creator_profiles(user_id,handle,display_name,bio,specialty,portrait,adult_attested,updated_at)
 values(u,p_handle,btrim(p_name),p_bio,p_specialty,p_portrait,true,now())
 on conflict(user_id) do update set handle=excluded.handle,display_name=excluded.display_name,bio=excluded.bio,specialty=excluded.specialty,portrait=excluded.portrait,updated_at=now();
 return public.ps_creator_me();
end $$;

create or replace function public.ps_creator_delete_profile()
returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid := public.ps_creator_verified();
begin
 delete from public.ps_creator_profiles where user_id=u;
 return true;
end $$;

revoke all on function public.ps_creator_me(),public.ps_creator_save(text,text,text,text,text,boolean),public.ps_creator_delete_profile() from public,anon,authenticated;
grant execute on function public.ps_creator_me(),public.ps_creator_save(text,text,text,text,text,boolean),public.ps_creator_delete_profile() to authenticated;
commit;
