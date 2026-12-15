import { createClient } from '@supabase/supabase-js'
import { strict as assert } from 'node:assert'
import clubs from '../src/content/clubs.json' with { type: 'json' }
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = process.env
if (url || key) {
  assert.ok(
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url ?? ''),
    'Provide a hosted Supabase URL',
  )
  assert.ok(/^sb_publishable_[\w-]+$/.test(key ?? ''), 'Only publishable keys are permitted')
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await db.from('clubs').select('id,data').eq('published', true)
  if (error) throw Error('Catalogue unavailable: ' + error.code)
  assert.deepEqual(data.map((c) => c.id).sort(), clubs.map((c) => c.id).sort())
  assert.equal(
    data.filter((c) => c.data.region === 'GCC').length,
    clubs.filter((c) => c.region === 'GCC').length,
  )
  const expected = new Map(clubs.map((c) => [c.id, c.crests]))
  for (const row of data) assert.deepEqual(row.data.crests, expected.get(row.id), row.id)
  console.log('Anonymous catalogue verified for', clubs.length, 'clubs')
} else console.log('Guest build without Supabase')
