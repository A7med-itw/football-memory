import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { migrate, historyFor, record, synchronize, db } from '../src/storage/log'
import type { Review } from '../src/model'
it('migrates exactly once and retries lost acknowledgements without cross-account writes', async () => {
  const e: Review = {
    id: crypto.randomUUID(),
    mode: 'choice',
    correct: true,
    target: 'bvb',
    hints: 0,
    at: Date.now(),
    mistake: null,
  }
  await Promise.all([record('guest', e), record('guest', e)])
  await migrate('a')
  await migrate('b')
  expect(await historyFor('guest')).toHaveLength(0)
  expect(await historyFor('b')).toHaveLength(0)
  const server = new Map<string, Review>()
  let failed = false
  const transport = {
    send: async (batch: Review[]) => {
      for (const row of batch) server.set(row.id, row)
      if (!failed) {
        failed = true
        throw Error('offline')
      }
    },
    pull: async (seq: number) =>
      seq
        ? []
        : [
            { ...e, seq: 1 },
            { ...e, id: 'other', seq: 2 },
          ],
  }
  await expect(synchronize('a', transport)).rejects.toThrow()
  expect((await historyFor('a'))[0].pending).toBe(1)
  await synchronize('a', transport)
  await synchronize('a', transport)
  expect(server.size).toBe(1)
  expect(await historyFor('a')).toHaveLength(2)
  expect(await db.cursors.get('a')).toMatchObject({ seq: 2 })
})
