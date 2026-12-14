import { expect, it } from 'vitest'
import { parseClubs, serialize } from '../src/content/transfer'
import { catalogue } from '../src/content/catalogue'
it('round-trips CSV and JSON and blocks duplicated or unsafe edits', () => {
  for (const format of ['csv', 'json'] as const)
    expect(parseClubs(serialize(catalogue, format), format)).toEqual(catalogue)
  const c = catalogue[0]
  for (const input of [[c, c], [{ ...c, en: '=1+1' }], [{ ...c, source: 'javascript:void(0)' }]])
    expect(() => parseClubs(JSON.stringify(input), 'json')).toThrow()
})
