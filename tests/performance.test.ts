import { expect, it } from 'vitest'
import { replay } from '../src/learning/engine'
import { catalogue } from '../src/content/catalogue'
import type { Review } from '../src/model'
it('rebuilds 5,000 reviews in under 2s', () => {
  const history = Array.from({ length: 5000 }, (_, i): Review => ({
    id: String(i),
    target: catalogue[i % 100].id,
    at: Date.UTC(2025, 0, 1) + i * 3600000,
    correct: i % 7 !== 0,
    mode: 'write',
    hints: 0,
    mistake: null,
  }))
  const start = performance.now()
  const result = replay(history)
  const ms = performance.now() - start
  console.info('5,000 events replayed in', Math.round(ms), 'ms')
  expect(result.size).toBe(100)
  expect(ms).toBeLessThan(2000)
})
