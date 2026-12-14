create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function public.is_admin() returns boolean language sql stable
set search_path = '' as $$
  select coalesce(auth.jwt()->'app_metadata'->>'role' = 'admin',false)
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create table public.profiles(
 id uuid primary key references auth.users on delete cascade,
 username text unique not null check(username ~ '^[a-z0-9_]{3,24}$'),
 code uuid unique not null default gen_random_uuid(),
 suspended boolean not null default false
);
create table public.clubs(
 id text primary key check(id ~ '^[a-z0-9-]{1,64}$'),
 data jsonb not null check(jsonb_typeof(data)='object' and data ?& array['en','ar','source','country','crests','region'] and data->>'source' like 'https://%'),
 published boolean not null default false,
 updated_at timestamptz not null default now()
);
create table public.reviews(
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 id uuid not null,
 target text not null check(length(target) between 1 and 100),
 at timestamptz not null check(at <= now()+interval '10 minutes' and at > '2020-01-01'),
 mode text not null check(mode in ('choice','write','reverse','country','league','stadium','founded')),
 correct boolean not null,
 hints smallint not null check(hints between 0 and 3),
 mistake text check(length(mistake)<=80),
 seq bigint generated always as identity unique,
 primary key(owner,id)
);
create index reviews_pull on public.reviews(owner,seq);
create table public.notifications(
 id bigint generated always as identity primary key,
 recipient uuid not null references auth.users on delete cascade,
 kind text not null, body text not null, seen boolean not null default false,
 created_at timestamptz not null default now()
);
create index inbox on public.notifications(recipient,created_at desc);
create table public.subscriptions(
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 endpoint text primary key check(endpoint like 'https://%' and length(endpoint)<2048),
 keys jsonb not null check(keys ?& array['p256dh','auth'])
);
alter table public.profiles enable row level security;
alter table public.clubs enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.subscriptions enable row level security;
revoke all on public.profiles,public.clubs,public.reviews,public.notifications,public.subscriptions from public, anon, authenticated;
grant select,insert(id,username),update(username,suspended) on public.profiles to authenticated;
grant select on public.clubs to anon,authenticated;
grant insert,update,delete on public.clubs to authenticated;
grant select,insert on public.reviews to authenticated;
grant select,update(seen) on public.notifications to authenticated;
grant select,insert,delete on public.subscriptions to authenticated;

create policy read_profile on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin());
create policy register_profile on public.profiles for insert to authenticated with check(id=auth.uid());
create policy moderate on public.profiles for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy published on public.clubs for select using(published);
create policy edit_content on public.clubs for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy read_log on public.reviews for select to authenticated using(owner=auth.uid());
create policy append_log on public.reviews for insert to authenticated with check(owner=auth.uid());
create policy inbox_read on public.notifications for select to authenticated using(recipient=auth.uid());
create policy inbox_seen on public.notifications for update to authenticated using(recipient=auth.uid());
create policy own_push on public.subscriptions for all to authenticated using(owner=auth.uid()) with check(owner=auth.uid());

create function public.admin_stats() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 return jsonb_build_object('users',(select count(*) from auth.users),'reviews',(select count(*) from public.reviews),'learners',(select count(distinct owner) from public.reviews));
end $$;
revoke all on function public.admin_stats() from public;
grant execute on function public.admin_stats() to authenticated;

-- Support projects configured to grant Data API privileges explicitly.
grant select on public.notifications to service_role;
grant select,delete on public.subscriptions to service_role;
