import { fsrs, createEmptyCard, Rating, type Card } from 'ts-fsrs'
import {
  isFact,
  facts,
  type Review,
  type Club,
  type Item,
  type Mode,
  type Question,
} from '../model'
import { rules } from '../rules'

const scheduler = fsrs({ request_retention: rules.retention, enable_fuzz: false })
export function day(at: number) {
  const d = new Date(at)
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
}
export function normalize(value: string) {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}|ـ/gu, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (v) => String(v.charCodeAt(0) - 1632))
    .replace(/[^\p{L}\p{N}]/gu, '')
}
export const names = (club: Club) => [club.en, club.ar, ...club.aliases]
export function matches(club: Club, input: string) {
  const token = normalize(input)
  return !!token && names(club).some((n) => normalize(n) === token)
}
export interface Memory {
  card: Card
  introduced: number
  write?: number
  reverse?: number
}
export function mastered(m?: Memory) {
  return !!(
    m &&
    m.card.stability >= rules.masteryDays &&
    m.write !== undefined &&
    m.reverse !== undefined &&
    m.write !== m.reverse
  )
}
export function replay(events: Review[]) {
  const cards = new Map<string, Memory>()
  const unique = Array.from(new Map(events.map((e) => [e.id, e])).values()).sort(
    (a, b) => a.at - b.at || a.id.localeCompare(b.id),
  )
  for (const e of unique) {
    const old = cards.get(e.target)
    const grade = !e.correct ? Rating.Again : e.hints ? Rating.Hard : Rating.Good
    const { card } = scheduler.next(old?.card ?? createEmptyCard(e.at), e.at, grade)
    const entry: Memory = { ...old, card, introduced: old?.introduced ?? e.at }
    if (!e.correct) {
      delete entry.write
      delete entry.reverse
    } else if (
      !e.hints &&
      old &&
      old.card.due.getTime() <= e.at &&
      day(e.at) > day(old.card.last_review!.getTime()) &&
      (e.mode === 'write' || e.mode === 'reverse')
    ) {
      entry[e.mode] = day(e.at)
    }
    cards.set(e.target, entry)
  }
  return cards
}
export function items(clubs: Club[], cards: Map<string, Memory>, fact = false): Item[] {
  if (fact) return clubs.map((club) => ({ club, key: club.id }))
  return clubs.flatMap((club) =>
    club.crests
      .filter((c) => c.era === 'current' || mastered(cards.get(club.id)))
      .map((crest) => ({
        club,
        crest,
        key: club.id + (crest.era === 'current' ? '' : '@' + crest.era),
      })),
  )
}
export function daily(cards: Map<string, Memory>, now: number) {
  return Array.from(cards).filter(
    ([key, m]) => !key.includes(':') && day(m.introduced) === day(now),
  ).length
}
export function schedule(
  pool: Item[],
  cards: Map<string, Memory>,
  now: number,
  priority: string[] = [],
  newPerDay: number = rules.newPerDay,
) {
  const due = pool
    .filter((i) => cards.has(i.key) && +cards.get(i.key)!.card.due <= now)
    .sort((a, b) => +cards.get(a.key)!.card.due - +cards.get(b.key)!.card.due)
  const fresh = pool
    .filter((i) => !cards.has(i.key))
    .sort((a, b) => Number(priority.includes(b.key)) - Number(priority.includes(a.key)))
  return [...due, ...fresh.slice(0, Math.max(0, newPerDay - daily(cards, now)))]
}
export function shuffle<T>(arr: T[]) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
export function factQueue(clubs: Club[], cards: Map<string, Memory>, now: number) {
  return clubs
    .flatMap((club) =>
      facts
        .filter((mode) => club[mode] != null)
        .map((mode) => ({ item: { club, key: club.id + ':' + mode }, mode })),
    )
    .filter((x) => +(cards.get(x.item.key)?.card.due ?? 0) <= now)
    .sort(
      (a, b) =>
        +(cards.get(a.item.key)?.card.due ?? now) - +(cards.get(b.item.key)?.card.due ?? now),
    )
}
export function question(item: Item, mode: Mode, pool: Item[], memory?: Memory): Question {
  const mask = !memory || memory.card.reps < 2 ? 0 : memory.card.stability >= 10 ? 2 : 1
  const seen = new Set([isFact(mode) ? item.club[mode] : item.club.id])
  const other = shuffle(pool)
    .filter((o) => {
      const value = isFact(mode) ? o.club[mode] : o.club.id
      if (value == null || seen.has(value) || (!isFact(mode) && o.crest?.era !== 'current'))
        return false
      seen.add(value)
      return true
    })
    .slice(0, 3)
  return { id: crypto.randomUUID(), item, mode, mask, options: shuffle([...other, item]) }
}
export function grade(q: Question, answer: string, hints: number, at: number): Review {
  const correct = q.mode === 'write' ? matches(q.item.club, answer) : answer === q.item.key
  return {
    id: q.id,
    target: q.item.key,
    mode: q.mode,
    at,
    hints,
    correct,
    mistake: correct || !answer ? null : answer.slice(0, 80),
  }
}
export function xp(e: Review) {
  return e.correct ? Math.max(2, (e.mode === 'write' ? 15 : 10) - e.hints * 3) : 0
}
export function report(events: Review[], now: number) {
  const days = new Set(events.map((e) => day(e.at)))
  const today = day(now)
  let streak = 0
  for (let d = days.has(today) ? today : today - 1; days.has(d); d--) streak++
  const points = events.reduce((sum, e) => sum + xp(e), 0)
  const correct = events.filter((e) => e.correct).length
  return {
    points,
    level: 1 + Math.floor(points / 150),
    correct,
    accuracy: events.length ? Math.round((100 * correct) / events.length) : 0,
    days,
    streak,
  }
}
