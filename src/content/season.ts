import retired from './retired.json'
import type { Club } from '../model'
export const gulf = ['SA', 'AE', 'OM', 'BH', 'QA', 'KW']
const divisions = new Map([
  ['DE', 'Bundesliga'],
  ['IT', 'Serie A'],
  ['EN', 'Premier League'],
  ['ES', 'La Liga'],
  ['FR', 'Ligue 1'],
  ['PT', 'Primeira Liga'],
  ['NL', 'Eredivisie'],
  ['TR', 'Süper Lig'],
  ['SC', 'Scottish Premiership'],
])
export function inSeason(c: Club) {
  if (retired.includes(c.id)) return false
  if (c.region === 'GCC') return gulf.includes(c.country)
  return typeof c.league === 'string' && c.league === divisions.get(c.country)
}
