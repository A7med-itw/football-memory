import { inSeason } from './season'
import raw from './clubs.json'
import type { Club, Crest } from '../model'
import { db } from '../storage/log'
import { api } from '../network/client'
const approved = new Map(
  raw.flatMap((c) => c.crests.map((x) => [x.file, { club: c.id, ...x }] as const)),
)
const safe = (s: unknown): s is string =>
  typeof s === 'string' && s.trim().length > 0 && s.length <= 150 && !/^[=+@\-\t\r\n]/.test(s)
const source = (url: string) => typeof url === 'string' && /^https:\/\/[a-z\d.-]+\//i.test(url)
export function validate(value: unknown): Club {
  if (!value || typeof value !== 'object') throw Error('Invalid club')
  const c = value as Club
  if (
    !/^[a-z0-9-]{1,64}$/.test(c.id) ||
    !inSeason(c) ||
    !safe(c.en) ||
    !safe(c.ar) ||
    !Array.isArray(c.aliases) ||
    !c.aliases.every(safe) ||
    !/^[A-Z]{2}$/.test(c.country) ||
    !['EU', 'GCC'].includes(c.region) ||
    !source(c.source) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(c.checked) ||
    (c.founded !== null &&
      (!Number.isInteger(c.founded) || c.founded < 1800 || c.founded > new Date().getFullYear())) ||
    (c.stadium !== null && !safe(c.stadium)) ||
    (c.league !== null && !safe(c.league)) ||
    !Array.isArray(c.crests)
  )
    throw Error('Invalid club fields')
  if (
    new Set(c.crests.map((x) => x.era)).size !== c.crests.length ||
    (c.crests.length && c.crests[0].era !== 'current')
  )
    throw Error('Invalid eras')
  for (const x of c.crests) {
    const known = approved.get(x.file)
    if (
      x.license === 'Device' ||
      !known ||
      known.club !== c.id ||
      !source(x.source) ||
      !['Public domain', 'CC0'].includes(x.license) ||
      !(['source', 'license', 'era', 'sha1'] as (keyof Crest)[]).every((k) => known[k] === x[k])
    )
      throw Error('Unreviewed crest')
  }
  return c
}
export const catalogue: Club[] = raw.map(validate)
export function mergeContent(overrides: Club[]) {
  const result = new Map(catalogue.map((c) => [c.id, c]))
  for (const c of overrides) if (inSeason(c)) result.set(c.id, validate(c))
  return [...result.values()]
}
export async function refreshContent() {
  if (!api) return
  const { data, error } = await api.from('clubs').select('id,data').eq('published', true)
  if (error) throw error
  const rows = data
    .filter((r) => inSeason({ ...r.data, id: r.id }))
    .map((r) => validate({ ...r.data, id: r.id }))
  await db.transaction('rw', db.content, async () => {
    await db.content.clear()
    await db.content.bulkPut(rows)
  })
}
