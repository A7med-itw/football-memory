import Dexie, { type EntityTable } from 'dexie'
import type { Review, Club } from '../model'
export type Stored = Review & { owner: string; pending: number }
export type DeviceImage = { owner: string; club: string; png: string }
type Cursor = { owner: string; seq: number }
class MemoryDB extends Dexie {
  events!: EntityTable<Stored, 'id'>
  cursors!: EntityTable<Cursor, 'owner'>
  images!: EntityTable<DeviceImage, 'club'>
  content!: EntityTable<Club, 'id'>
  constructor() {
    super('football-memory')
    this.version(1).stores({
      events: '[owner+id],owner,[owner+pending]',
      cursors: 'owner',
      content: 'id',
    })
    this.version(2).stores({ images: '[owner+club],owner' })
  }
}
export const db = new MemoryDB()
export const historyFor = (owner: string) => db.events.where('owner').equals(owner).sortBy('at')
export async function record(owner: string, e: Review) {
  await db.transaction('rw', db.events, async () => {
    if (!(await db.events.where({ owner, id: e.id }).count()))
      await db.events.add({ ...e, owner, pending: 1 })
  })
}
export async function migrate(owner: string) {
  if (owner === 'guest' || !owner) throw Error('Account required')
  await db.transaction('rw', db.events, async () => {
    const guest = await historyFor('guest')
    for (const e of guest) {
      if (!(await db.events.where({ owner, id: e.id }).count()))
        await db.events.add({ ...e, owner, pending: 1 })
    }
    await db.events.where('owner').equals('guest').delete()
  })
}
export type Transport = {
  send: (batch: Stored[]) => Promise<void>
  pull: (seq: number) => Promise<Array<Review & { seq: number }>>
}
export async function synchronize(owner: string, transport: Transport) {
  if (owner === 'guest') return
  for (;;) {
    const batch = await db.events.where('[owner+pending]').equals([owner, 1]).limit(100).toArray()
    if (!batch.length) break
    await transport.send(batch)
    await db.transaction('rw', db.events, async () => {
      for (const e of batch) await db.events.where({ owner, id: e.id }).modify({ pending: 0 })
    })
  }
  for (;;) {
    const cursor = (await db.cursors.get(owner))?.seq ?? 0
    const page = await transport.pull(cursor)
    if (!page.length) break
    await db.transaction('rw', db.events, db.cursors, async () => {
      await db.events.bulkPut(page.map(({ seq, ...e }) => ({ ...e, owner, pending: 0 })))
      const current = (await db.cursors.get(owner))?.seq ?? 0
      await db.cursors.put({ owner, seq: Math.max(current, ...page.map((e) => e.seq)) })
    })
    if (page.length < 200) break
  }
}
