import { expect, it } from 'vitest'
import { database, uid } from './postgres'
it('isolates immutable review events, profiles, draft content and admin summaries', async () => {
  const { db, login } = await database()
  try {
    await login(1)
    const insert = (user: number) =>
      db.query('select append_reviews($1,$2)', [
        uid(user),
        JSON.stringify([
          {
            id: uid(4),
            target: 'bvb',
            at: new Date().toISOString(),
            mode: 'write',
            correct: true,
            hints: 0,
          },
        ]),
      ])
    await insert(1)
    await insert(1)
    expect((await db.query('select * from reviews')).rows).toHaveLength(1)
    await expect(db.query('insert into reviews default values')).rejects.toThrow()
    await expect(insert(2)).rejects.toThrow()
    await expect(db.query('delete from reviews')).rejects.toThrow()
    await expect(db.query('select admin_stats()')).rejects.toThrow()
    await db.query(
      `insert into subscriptions(endpoint,keys) values ('https://example.org/device','{"p256dh":"test","auth":"test"}')`,
    )
    await login(2)
    expect((await db.query('select * from subscriptions')).rows).toHaveLength(0)
    await db.exec('reset role; set role service_role')
    expect((await db.query('select * from subscriptions')).rows).toHaveLength(1)
    expect((await db.query('select * from notifications')).rows).toHaveLength(0)
    await login(2)
    expect((await db.query('select * from reviews')).rows).toHaveLength(0)
    const club =
      'insert into clubs(id,data) values (\'bvb\',\'{"en":"BVB","ar":"دورتموند","country":"DE","region":"EU","crests":[],"source":"https://example.org"}\')'
    await expect(db.query(club)).rejects.toThrow()
    await login(3, true)
    await db.query(club)
    expect((await db.query('select admin_stats() as stats')).rows[0]).toMatchObject({
      stats: { reviews: 1 },
    })
    await login(0)
    expect((await db.query('select * from clubs')).rows).toHaveLength(0)
    await expect(db.query('select * from reviews')).rejects.toThrow()
  } finally {
    await db.close()
  }
})
