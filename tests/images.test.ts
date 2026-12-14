import { it, expect } from 'vitest'
import { catalogue, validate } from '../src/content/catalogue'
import { serialize } from '../src/content/transfer'
import { withDeviceImages } from '../src/storage/artwork'
it('keeps device images outside of published data and imports and exports', () => {
  const png = 'data:image/png;base64,AA=='
  const [published, missing] = [catalogue[0], catalogue.find((c) => !c.crests.length)!]
  const clubs = [published, missing]
  const enriched = withDeviceImages(
    clubs,
    clubs.map((c) => ({ club: c.id, owner: 'guest', png })),
  )
  expect(enriched[0]).toBe(published)
  expect(enriched[1].crests[0].license).toBe('Device')
  expect(missing.crests).toHaveLength(0)
  for (const fmt of ['csv', 'json'] as const) expect(() => serialize(enriched, fmt)).toThrow()
  expect(() => validate(enriched[1])).toThrow()
})
