import retired from '../src/content/retired.json' with { type: 'json' }
import clubs from '../src/content/clubs.json' with { type: 'json' }
const json = JSON.stringify(clubs).replaceAll("'", "''")
if (!retired.every((id) => /^[a-z0-9-]+$/.test(id))) throw Error('Invalid retirement')
console.log(`begin;
update public.clubs set published=false,updated_at=now() where published and id in ('${retired.join("','")}');
insert into public.clubs (id,data,published)
select value->>'id',value,true from jsonb_array_elements('${json}'::jsonb)
on conflict(id) do nothing;
commit;`)
