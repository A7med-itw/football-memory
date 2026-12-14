create table public.friendships (
 sender uuid references public.profiles on delete cascade,
 recipient uuid references public.profiles on delete cascade,
 accepted boolean not null default false,
 primary key(sender,recipient),check(sender<>recipient)
);
create unique index one_pair on public.friendships(least(sender,recipient),greatest(sender,recipient));
create table public.rooms(
 id uuid primary key default gen_random_uuid(),
 host uuid not null references public.profiles on delete cascade,
 kind text not null check(kind in ('duel','async','private','league','speed')),
 league text,
 opponent uuid references public.profiles on delete cascade,
 created_at timestamptz not null default now(),
 started timestamptz,
 expires timestamptz not null
);
create index room_host on public.rooms(host,created_at);
create table public.players(
 room uuid references public.rooms on delete cascade,
 player uuid references public.profiles on delete cascade,
 score int not null default 0, answered int not null default 0,
 primary key(room,player)
);
create index player_rooms on public.players(player);
create table private.rounds(
 room uuid references public.rooms on delete cascade,
 n int not null, prompt jsonb not null, answer text not null,
 primary key(room,n)
);
create table private.attempts(
 room uuid, player uuid, n int, points int not null,
 submitted timestamptz not null default clock_timestamp(),
 primary key(room,player,n),
 foreign key(room,player) references public.players on delete cascade,
 foreign key(room,n) references private.rounds on delete cascade
);
alter table public.friendships enable row level security;
alter table public.rooms enable row level security;
alter table public.players enable row level security;
revoke all on public.friendships,public.players,public.rooms from public,anon,authenticated;
grant select on public.friendships,public.players,public.rooms to authenticated;

create function private.active_user() returns uuid language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and not suspended) then raise exception 'profile required'; end if;
 return auth.uid();
end $$;
create function private.member(r uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.players where room=r and player=auth.uid())
$$;
create policy contacts on public.friendships for select to authenticated using(auth.uid() in(sender,recipient));
create policy read_room on public.rooms for select to authenticated using(private.member(id));
create policy read_players on public.players for select to authenticated using(private.member(room));
alter publication supabase_realtime add table public.players,public.rooms,public.notifications;

create function public.connect_friend(handle text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=private.active_user(); other_id uuid;
begin
 select id into strict other_id from public.profiles where not suspended and (username=lower(trim(handle)) or code::text=trim(handle));
 if other_id=me then raise exception 'self'; end if;
 update public.friendships set accepted=true where sender=other_id and recipient=me and not accepted;
 if found then
 insert into public.notifications(recipient,kind,body) select other_id,'accepted',username from public.profiles where id=me;
 else
 insert into public.friendships(sender,recipient) values(me,other_id) on conflict do nothing;
 if found then insert into public.notifications(recipient,kind,body) select other_id,'request',username from public.profiles where id=me;end if;
 end if;
end $$;
create function public.contacts() returns table(username text,accepted boolean,incoming boolean)
language sql stable security definer set search_path='' as $$
 select p.username,f.accepted,f.recipient=auth.uid() from public.friendships f join public.profiles p
 on p.id in (f.sender,f.recipient) and p.id<>auth.uid()
 where auth.uid() in(f.sender,f.recipient) and not p.suspended
$$;
create function public.rankings(friends_only boolean) returns table(username text,points bigint)
language sql stable security definer set search_path='' as $$
 select p.username,sum(s.score) from public.profiles p join public.players s on s.player=p.id
 where not p.suspended and (not friends_only or p.id=auth.uid() or exists(
 select 1 from public.friendships f where f.accepted and p.id in(f.sender,f.recipient) and auth.uid() in(f.sender,f.recipient)))
 group by p.id order by 2 desc,p.username limit 100
$$;

create function public.create_room(game text,competition text default null,rival text default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=private.active_user(); rid uuid; other_id uuid; target record; count_rounds int:=0; options jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended(me::text,1));
 if (select count(*) from public.rooms where host=me and created_at>now()-interval '1 hour')>=20 then raise exception 'hourly limit';end if;
 if game='async' or rival is not null then
 select id into strict other_id from public.profiles where username=rival and not suspended;
 if not exists(select from public.friendships where accepted and me in(sender,recipient) and other_id in(sender,recipient) and other_id<>me) then raise exception 'friend required';end if;
 end if;
 insert into public.rooms(host,kind,opponent,league,started,expires)
 values(me,game,other_id,competition,case when game in ('async','speed') then now() end,
 now()+case game when 'async' then interval '48 hours' when 'speed' then interval '60 seconds' else interval '10 minutes' end)
 returning id into rid;
 insert into public.players(room,player) values(rid,me);
 for target in select id,data from public.clubs where published and data->>'founded' is not null
 and (game<>'league' or data->>'league'=competition) order by random() limit 10 loop
 count_rounds:=count_rounds+1;
 select jsonb_agg(v order by random()) into options from (
 (select distinct data->>'founded' as v from public.clubs where published and data->>'founded'<>target.data->>'founded' order by 1)
 ) years;
 select jsonb_agg(v order by random()) into options from
 ((select value v from jsonb_array_elements_text(options) order by random() limit 3)
 union all select target.data->>'founded') choices;
 if jsonb_array_length(options)<>4 then raise exception 'insufficient options';end if;
 insert into private.rounds values(rid,count_rounds,jsonb_build_object('en',target.data->>'en','ar',target.data->>'ar','options',options),target.data->>'founded');
 end loop;
 if count_rounds<2 then raise exception 'insufficient clubs';end if;
 if other_id is not null then insert into public.notifications(recipient,kind,body) values(other_id,'challenge',rid::text);end if;
 return rid;
end $$;

create function public.join_room(rid uuid) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=private.active_user(); r public.rooms;
begin
 select * into strict r from public.rooms where id=rid for update;
 if private.member(rid) then return;end if;
 if r.expires<=clock_timestamp() or (r.started is not null and r.kind<>'async') or
 (r.opponent is not null and r.opponent<>me) or
 (select count(*) from public.players where room=rid)>=(case when r.kind='private' then 4 else 2 end)
 then raise exception 'closed';end if;
 insert into public.players(room,player) values(rid,me);
 if r.kind in ('duel','league') then update public.rooms set started=now(),expires=now()+interval '120 seconds' where id=rid;end if;
end $$;

create function public.start_room(rid uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.rooms set started=now(),expires=now()+interval '120 seconds'
 where id=rid and kind='private' and host=private.active_user() and started is null and expires>now()
 and (select count(*) from public.players where room=rid)>=2;
 if not found then raise exception 'cannot start';end if;
end $$;

create function public.room_state(rid uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare me uuid:=private.active_user(); r public.rooms; current_n int; part jsonb;
begin
 select * into strict r from public.rooms where id=rid and private.member(rid);
 select answered+1 into current_n from public.players where room=rid and player=me;
 if r.started is not null and r.expires>now() then select prompt into part from private.rounds where room=rid and n=current_n;end if;
 return jsonb_build_object('room',r,'n',current_n,'prompt',part,'server_time',now(),
 'total',(select count(*) from private.rounds where room=rid),
 'players',(select jsonb_agg(jsonb_build_object('username',p.username,'points',s.score,'answered',s.answered) order by s.score desc,p.username)
 from public.players s join public.profiles p on p.id=s.player where s.room=rid));
end $$;

create function public.answer_round(rid uuid,ordinal int,choice text) returns int
language plpgsql security definer set search_path='' as $$
declare me uuid:=private.active_user(); k private.rounds; result int; done int;
begin
 select answered into strict done from public.players where room=rid and player=me for update;
 if ordinal<>done+1 or not exists(select from public.rooms where id=rid and started<=clock_timestamp() and expires>clock_timestamp()) then raise exception 'closed';end if;
 select * into strict k from private.rounds where room=rid and n=ordinal;
 if choice is null or not ((k.prompt->'options') ? choice) then raise exception 'invalid answer';end if;
 result:=case when k.answer=choice then 10 else 0 end;
 insert into private.attempts(room,player,n,points) values(rid,me,ordinal,result);
 update public.players set score=score+result,answered=answered+1 where room=rid and player=me;
 return result;
end $$;

revoke execute on function public.connect_friend(text),public.contacts(),public.rankings(boolean),public.create_room(text,text,text),public.join_room(uuid),public.start_room(uuid),public.room_state(uuid),public.answer_round(uuid,int,text) from public,anon;
grant execute on function public.connect_friend(text),public.contacts(),public.rankings(boolean),public.create_room(text,text,text),public.join_room(uuid),public.start_room(uuid),public.room_state(uuid),public.answer_round(uuid,int,text) to authenticated;
