import Papa from 'papaparse'
import { validate } from './catalogue'
import type { Club } from '../model'

export function serialize(clubs: Club[], format: 'csv' | 'json') {
  if (clubs.some((c) => c.crests.some((x) => x.license === 'Device')))
    throw Error('Private artwork')
  if (format === 'json') return JSON.stringify(clubs, null, 2)
  return Papa.unparse(
    clubs.map((c) => ({
      ...c,
      aliases: JSON.stringify(c.aliases),
      crests: JSON.stringify(c.crests),
    })),
    { escapeFormulae: true },
  )
}
export function parseClubs(text: string, format: 'csv' | 'json'): Club[] {
  let rows: unknown
  if (format === 'json') rows = JSON.parse(text)
  else {
    const result = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true })
    if (result.errors.length) throw Error('Malformed CSV')
    rows = result.data.map((r) => ({
      ...r,
      aliases: JSON.parse(r.aliases),
      crests: JSON.parse(r.crests),
      founded: r.founded ? Number(r.founded) : null,
      league: r.league || null,
      stadium: r.stadium || null,
    }))
  }
  if (!Array.isArray(rows) || !rows.length || rows.length > 1000) throw Error('Invalid count')
  const records = rows.map(validate)
  if (new Set(records.map((c) => c.id)).size !== records.length) throw Error('Duplicate club')
  return records
}
