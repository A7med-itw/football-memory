import retired from '../src/content/retired.json' with { type: 'json' }
import clubs from '../src/content/clubs.json' with { type: 'json' }
import pending from '../src/content/pending.json' with { type: 'json' }
const json = (value) => JSON.stringify(value).replaceAll("'", "''")
const withheld = [...retired, ...pending.map((c) => c.id)]
if (new Set([...withheld, ...clubs.map((c) => c.id)]).size !== withheld.length + clubs.length)
  throw Error('Duplicate club across publication lists')
if (!withheld.every((id) => /^[a-z0-9-]+$/.test(id))) throw Error('Invalid club ID')
console.log(`begin;
create temporary table release_clubs on commit drop as
select value->>'id' as id, value as data from jsonb_array_elements('${json(clubs)}'::jsonb);
insert into private.reviewed_crests (club,variants)
select id,data->'crests' from release_clubs
on conflict(club) do update set variants=excluded.variants;

update public.clubs set published=false,updated_at=now()
where published and id in ('${withheld.join("','")}');
delete from private.reviewed_crests where club in ('${withheld.join("','")}');
insert into public.clubs (id,data,published)
select value->>'id',value,false from jsonb_array_elements('${json(pending)}'::jsonb)
on conflict(id) do nothing;

-- Retain administrator fact edits when shipping a revised image set.
insert into public.clubs as existing (id,data,published)
select id,data,true from release_clubs
on conflict(id) do update set
  data=jsonb_set(existing.data,'{crests}',excluded.data->'crests'),
  published=true,updated_at=now()
where not existing.published or existing.data->'crests' is distinct from excluded.data->'crests';
commit;`)
