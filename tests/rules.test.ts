import { expect, it } from 'vitest'
import { rules } from '../src/rules'
it('keeps the catalogue target and daily review limits', () => {
  expect(rules.europe + rules.gcc).toBe(100)
  expect(rules.newPerDay).toBe(15)
  expect(rules.retention).toBe(0.9)
})
