import clubs from '../src/content/clubs.json' with { type: 'json' }
const json = JSON.stringify(clubs).replaceAll("'", "''")
console.log(`insert into public.clubs (id,data,published)
select value->>'id',value,true from jsonb_array_elements('${json}'::jsonb)
on conflict(id) do nothing;`)
