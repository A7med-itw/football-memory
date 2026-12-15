-- The versioned catalogue seed is the only writer of the crest register.
create table private.reviewed_crests (
  club text primary key,
  variants jsonb not null check (
    (jsonb_typeof(variants) = 'array'
      and variants #>> '{0,era}' = 'current'
      and variants #>> '{0,file}' ~ '^[a-z0-9-]+[.](svg|png|jpg|webp)$'
      and variants #>> '{0,sha1}' ~ '^[a-f0-9]{40}$') is true
  )
);
alter table private.reviewed_crests enable row level security;
revoke all on private.reviewed_crests from public, anon, authenticated;

create function private.check_club_crests() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.published and not exists (
    select 1 from private.reviewed_crests
    where club = new.id and variants = new.data->'crests'
  ) then
    raise exception 'Published clubs require their reviewed crests' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.check_club_crests() from public, anon, authenticated;
create trigger check_club_crests before insert or update on public.clubs
  for each row execute function private.check_club_crests();
