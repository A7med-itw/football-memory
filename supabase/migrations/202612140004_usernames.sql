-- A rename keeps the private invitation code, friendships and review owner intact.
create function public.set_username(handle text) returns text
language plpgsql security definer set search_path='' as $$
declare me uuid := auth.uid(); chosen text := lower(btrim(handle));
begin
  if me is null or chosen is null or chosen !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'invalid username' using errcode='22023';
  end if;
  insert into public.profiles as p(id,username) values(me,chosen)
    on conflict(id) do update set username=excluded.username where not p.suspended;
  if not found then raise exception 'profile suspended' using errcode='42501'; end if;
  return chosen;
end $$;

create function public.search_profiles(prefix text) returns table(username text)
language plpgsql stable security definer set search_path='' as $$
declare me uuid := private.active_user(); term text := lower(btrim(prefix));
begin
  if term is null or term !~ '^[a-z0-9_]{2,24}$' then return; end if;
  return query select p.username from public.profiles p
    where p.id <> me and not p.suspended and starts_with(p.username,term)
    order by p.username limit 8;
end $$;

revoke all on function public.set_username(text), public.search_profiles(text) from public, anon;
grant execute on function public.set_username(text), public.search_profiles(text) to authenticated;
