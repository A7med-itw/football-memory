import { it, expect } from 'vitest'
import { catalogue, validate } from '../src/content/catalogue'
import { serialize, parseClubs } from '../src/content/transfer'
import type { Club } from '../src/model'

it('rejects device images in both directions of content transfer', () => {
  const legacy = {
    ...catalogue[0],
    crests: [{ file: 'data:image/png;base64,AA==', license: 'Device', era: 'current' }],
  }
  expect(() => validate(legacy)).toThrow()
  expect(() => parseClubs(JSON.stringify([legacy]), 'json')).toThrow()
  for (const fmt of ['csv', 'json'] as const)
    expect(() => serialize([legacy as unknown as Club], fmt)).toThrow()
})
