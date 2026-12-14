import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'

export const uid = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
export async function database() {
  const db = new PGlite()
  await db.exec(`
 create role anon; create role authenticated; create role service_role bypassrls;
 create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ${Array.from({ length: 6 }, (_, i) => "('" + uid(i + 1) + "')").join(',')};
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt',true),''),'{}')::jsonb $$;
 grant usage on schema auth to authenticated,anon;
 create publication supabase_realtime;
 `)
  for (const file of readdirSync('supabase/migrations')
    .filter((f) => f.endsWith('.sql'))
    .sort())
    await db.exec(readFileSync('supabase/migrations/' + file, 'utf8'))
  const login = (n: number, admin = false) =>
    db.exec(
      `reset role; set role ${n ? 'authenticated' : 'anon'}; set test.uid='${n ? uid(n) : ''}'; set test.jwt='${admin ? '{"app_metadata":{"role":"admin"}}' : '{}'}';`,
    )
  return { db, login }
}
