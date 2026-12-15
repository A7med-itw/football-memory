import { expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { catalogue, validate, mergeContent } from '../src/content/catalogue'
import { names, normalize, items, question } from '../src/learning/engine'
import pending from '../src/content/pending.json'
import { rules } from '../src/rules'
it('checks the regional split, non-ambiguous aliases and every shipped file', () => {
  expect(catalogue.filter((c) => c.region === 'EU')).toHaveLength(80)
  expect(catalogue.filter((c) => c.region === 'GCC')).toHaveLength(69)
  const all = [...catalogue, ...pending]
  expect(all).toHaveLength(rules.europe + rules.gcc)
  expect(pending.every((c) => c.crests.length === 0)).toBe(true)
  expect(mergeContent([...pending, { ...catalogue[0], crests: [] }])).toEqual(catalogue)
  expect(() => validate({ ...catalogue[0], crests: [] })).toThrow()
  expect(new Set(all.map((c) => c.id)).size).toBe(rules.europe + rules.gcc)
  for (const [country, count] of Object.entries({
    OM: 47,
    SA: 174,
    AE: 68,
    QA: 20,
    KW: 19,
    BH: 24,
  }))
    expect(all.filter((c) => c.country === country)).toHaveLength(count)
  expect(catalogue.every((c) => c.crests[0].era === 'current')).toBe(true)
  const dropped = { ...catalogue[0], id: 'vfl-wolfsburg', league: '2. Bundesliga' }
  expect(mergeContent([dropped])).toEqual(catalogue)
  expect(() => validate({ ...dropped, id: 'another', region: 'GCC' })).toThrow()
  expect(() => validate({ ...dropped, id: 'another' })).toThrow()
  const ids = new Map<string, string>()
  const files = []
  for (const club of catalogue) {
    expect(['BH', 'KW', 'OM', 'QA', 'SA', 'AE'].includes(club.country)).toBe(club.region === 'GCC')
    for (const s of names(club)) {
      const token = normalize(s)
      if (ids.has(token)) expect(ids.get(token), token).toBe(club.id)
      ids.set(token, club.id)
    }
    for (const c of club.crests) {
      const svg = readFileSync('public/crests/' + c.file)
      expect(createHash('sha1').update(svg).digest('hex')).toBe(c.sha1)
      if (c.file.endsWith('.svg'))
        expect(svg.toString()).not.toMatch(
          /<script|<foreignObject|\son\w+=|(?:href|src)="(?!#)|@import|url\((?!#)/i,
        )
      if (c.license === 'Non-commercial fan project') {
        expect(c.source).toMatch(/^https:\/\/football-logos\.cc\/ar\/[a-z-]+\/[a-z0-9-]+\/$/)
        expect(c.file).toBe(club.id + '.webp')
        expect(svg.toString('ascii', 8, 12)).toBe('WEBP')
      } else expect(c.source).toMatch(/^https:\/\/commons.wikimedia.org\/wiki\/File:/)
      files.push(c.file)
    }
  }
  expect(files.sort()).toEqual(
    readdirSync('public/crests')
      .filter((f) => !f.startsWith('.'))
      .sort(),
  )
})
it('rejects remote substitutions and supplies 20 distinct placement prompts', () => {
  expect(() => validate({ ...catalogue[0], crests: [{ file: 'https://unreviewed' }] })).toThrow()
  const pool = items(catalogue, new Map())
  expect(pool.length).toBeGreaterThanOrEqual(rules.placementSize)
  for (const item of pool) {
    const q = question(item, 'reverse', pool)
    expect(new Set(q.options.map((o) => o.key)).size).toBe(4)
    expect(q.options).toContain(item)
  }
})
