export type Lang = 'ar' | 'en'
export type Crest =
  PublishedCrest | { license: 'Device'; file: string; era: 'current'; source?: never; sha1?: never }
export interface PublishedCrest {
  file: string
  source: string
  license: 'Public domain' | 'CC0'
  sha1: string
  era: string
}
export interface Club {
  id: string
  en: string
  ar: string
  aliases: string[]
  country: string
  region: 'EU' | 'GCC'
  founded: number | null
  stadium: string | null
  league: string | null
  source: string
  checked: string
  crests: Crest[]
}
export const facts = ['country', 'league', 'founded', 'stadium'] as const
export type Fact = (typeof facts)[number]
export type Mode = 'choice' | 'reverse' | 'write' | Fact
export interface Review {
  id: string
  target: string
  at: number
  mode: Mode
  correct: boolean
  hints: number
  mistake: string | null
}
export interface Item {
  club: Club
  crest?: Crest
  key: string
}
export interface Question {
  id: string
  item: Item
  mode: Mode
  options: Item[]
  mask: number
}
export const isFact = (mode: Mode): mode is Fact => facts.some((f) => f === mode)
export const imagePath = (crest: Crest) =>
  crest.license === 'Device' ? crest.file : import.meta.env.BASE_URL + 'crests/' + crest.file
const regions = {
  ar: new Intl.DisplayNames(['ar'], { type: 'region' }),
  en: new Intl.DisplayNames(['en'], { type: 'region' }),
}
export function country(code: string, lang: Lang) {
  if (code === 'EN') return lang === 'ar' ? 'إنجلترا' : 'England'
  if (code === 'SC') return lang === 'ar' ? 'اسكتلندا' : 'Scotland'
  return regions[lang].of(code) ?? code
}
export function label(item: Item, mode: Mode, lang: Lang) {
  const c = item.club
  if (mode === 'country') return country(c.country, lang)
  if (isFact(mode)) return String(c[mode] ?? '—')
  return c[lang]
}
