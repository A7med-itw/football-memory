import { expect, it } from 'vitest'
import {
  daily,
  grade,
  items,
  mastered,
  matches,
  normalize,
  question,
  replay,
  schedule,
  report,
} from '../src/learning/engine'
import { catalogue } from '../src/content/catalogue'
import type { Club, Review } from '../src/model'
const now = Date.parse('2026-01-01T12:00:00Z')
const review = (n: number): Review => ({
  id: String(n),
  at: now + n * 86400000,
  target: 'bvb',
  mode: n % 2 ? 'write' : 'reverse',
  hints: 0,
  correct: true,
  mistake: null,
})
const club: Club = {
  ...catalogue[0],
  id: 'bvb',
  en: 'Borussia Dortmund',
  ar: 'بوروسيا دورتموند',
  aliases: ['BVB', 'دورتموند'],
  crests: [catalogue[0].crests[0], { ...catalogue[0].crests[0], era: '1964' }],
}
it('normalizes accents, tatweel and diacritics but rejects fragments', () => {
  expect(normalize('إِشْـبِيلِيّة')).toBe(normalize('اشبيلية'))
  expect(normalize('MÜNCHEN ٠٩')).toBe('munchen09')
  expect(matches(club, 'دُورتموند')).toBe(true)
  expect(matches(club, 'b.v.b.')).toBe(true)
  expect(matches(club, 'Borussia')).toBe(false)
  expect(matches(club, '')).toBe(false)
})
it('orders due work before new cards and caps introductions', () => {
  const cards = replay([review(0)])
  const pool = items(
    [club, ...Array.from({ length: 25 }, (_, n) => ({ ...club, id: 'c' + n }))],
    cards,
  )
  expect(daily(cards, now)).toBe(1)
  expect(schedule(pool, cards, now)).toHaveLength(14)
  const tomorrow = schedule(pool, cards, now + 86400000)
  expect(tomorrow[0].key).toBe('bvb')
  expect(tomorrow).toHaveLength(16)
})
it('replays idempotently regardless of sync order and requires independent recall', () => {
  const a = [0, 1, 8, 31, 65, 132].map(review)
  const cards = replay(a)
  expect(replay([a[1], ...a.toReversed()])).toEqual(cards)
  expect(mastered(cards.get('bvb'))).toBe(true)
  expect(items([club], cards)).toHaveLength(2)
  expect(mastered(replay(a.map((e) => ({ ...e, hints: 1 }))).get('bvb'))).toBe(false)
  expect(mastered(replay(a.map((e) => ({ ...e, mode: 'choice' }))).get('bvb'))).toBe(false)
  expect(items([club], replay([...a, { ...review(140), correct: false }]))).toHaveLength(1)
})
it('grades both directions and does not award skipped responses', () => {
  const pool = items([club], new Map())
  expect(grade(question(pool[0], 'write', pool), 'BVB', 0, now).correct).toBe(true)
  expect(grade(question(pool[0], 'reverse', pool), 'bvb', 1, now).correct).toBe(true)
  expect(grade(question(pool[0], 'choice', pool), '', 0, now).correct).toBe(false)
  expect(report([review(0), review(1)], now + 86400000)).toMatchObject({
    streak: 2,
    points: 25,
    accuracy: 100,
  })
})
it('allows reviews only, lower and higher daily limits without rescheduling due work', () => {
  const cards = replay([review(0)])
  const pool = items(
    [club, ...Array.from({ length: 23 }, (_, n) => ({ ...club, id: 'x' + n }))],
    cards,
  )
  expect(schedule(pool, cards, now, [], 3)).toHaveLength(2)
  expect(schedule(pool, cards, now, [], 21)).toHaveLength(20)
  expect(schedule(pool, cards, now + 86400000, [], 0).map((x) => x.key)).toEqual(['bvb'])
})
