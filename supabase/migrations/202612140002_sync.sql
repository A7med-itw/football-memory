-- Assign sequence IDs only after serializing pushes for this account.
revoke insert on public.reviews from authenticated;
create function public.append_reviews(account uuid, batch jsonb) returns void
language plpgsql security definer set search_path='' as $$
begin
 if account is distinct from auth.uid() or account is null or jsonb_array_length(batch)>100
 then raise exception 'invalid batch'; end if;
 perform pg_advisory_xact_lock(hashtextextended(account::text,0));
 insert into public.reviews(owner,id,target,at,mode,correct,hints,mistake)
 select account,r.id,r.target,r.at,r.mode,r.correct,r.hints,r.mistake
 from jsonb_to_recordset(batch) as r(id uuid,target text,at timestamptz,mode text,correct boolean,hints smallint,mistake text)
 on conflict(owner,id) do nothing;
end $$;
revoke all on function public.append_reviews(uuid,jsonb) from public;
grant execute on function public.append_reviews(uuid,jsonb) to authenticated;
