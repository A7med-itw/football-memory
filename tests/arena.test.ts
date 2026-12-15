import { expect, it } from 'vitest'
import { database, uid } from './postgres'
import { execFileSync } from 'node:child_process'
it('locks membership, clocks, private keys, rankings and one server score per round', async () => {
  const { db, login } = await database()
  const scalar = async <T = string>(sql: string) =>
    (await db.query<{ v: T }>('select (select ' + sql + ') as v')).rows[0].v
  try {
    const seed = execFileSync(process.execPath, ['scripts/seed.mjs'], { encoding: 'utf8' })
    await db.exec(seed)
    await db.exec(
      `update clubs set data=jsonb_set(data,'{stadium}','"Edited venue"') where id='arsenal'`,
    )
    await db.exec(seed)
    expect(await scalar("data->>'stadium' from clubs where id='arsenal'")).toBe('Edited venue')
    expect(await scalar('count(*)::int from clubs where not published')).toBe(283)
    expect(await scalar('count(*)::int from clubs where published')).toBe(149)
    await login(0)
    expect(await scalar('count(*)::int from clubs')).toBe(149)
    await expect(db.query('select * from private.reviewed_crests')).rejects.toThrow()
    await login(6, true)
    await expect(db.query('update clubs set published=true where not published')).rejects.toThrow(
      /reviewed crests/,
    )
    await expect(
      db.query(
        `update clubs set data=jsonb_set(data,'{crests,0,file}','"wrong.png"') where id='arsenal'`,
      ),
    ).rejects.toThrow(/reviewed crests/)
    await db.exec('reset role')
    for (let i = 1; i <= 5; i++)
      await db.query('insert into profiles(id,username) values($1,$2)', [uid(i), 'user' + i])
    await login(1)
    await scalar("connect_friend('user2')")
    await expect(scalar("create_room('async',null,'user2')")).rejects.toThrow()
    await login(2)
    await scalar("connect_friend('user1')")
    const asyncId = await scalar("create_room('async',null,'user1')")
    expect(
      await scalar<boolean>(
        "expires-created_at=interval '48 hours' from rooms where id='" + asyncId + "'",
      ),
    ).toBe(true)
    await login(1)
    await scalar("join_room('" + asyncId + "')")
    const duel = await scalar("create_room('duel')")
    const league = await scalar("create_room('league','Saudi Pro League')")
    const speed = await scalar("create_room('speed')")
    expect(
      await scalar("expires-started=interval '60 seconds' from rooms where id='" + speed + "'"),
    ).toBe(true)
    await login(2)
    await expect(scalar("join_room('" + speed + "')")).rejects.toThrow()
    for (const room of [duel, league]) {
      await scalar("join_room('" + room + "')")
      expect(await scalar("started is not null from rooms where id='" + room + "'")).toBe(true)
      const state = await scalar<{ prompt: { options: string[] }; total: number }>(
        "room_state('" + room + "')",
      )
      expect(state.prompt.options.length).toBe(4)
      expect(state.prompt).not.toHaveProperty('answer')
      expect(state.total).toBe(10)
    }
    await login(3)
    await expect(scalar("join_room('" + asyncId + "')")).rejects.toThrow()
    const rid = await scalar("create_room('private')")
    await expect(db.query('select * from private.rounds')).rejects.toThrow()
    for (const i of [1, 2, 4]) {
      await login(i)
      await scalar("join_room('" + rid + "')")
    }
    await login(5)
    await expect(scalar("join_room('" + rid + "')")).rejects.toThrow()
    await expect(scalar("room_state('" + rid + "')")).rejects.toThrow()
    await login(3)
    await scalar("start_room('" + rid + "')")
    await expect(db.query('update players set score=9999')).rejects.toThrow()
    await db.exec('reset role')
    const key = await scalar("answer from private.rounds where room='" + rid + "' and n=1")
    await login(1)
    const answer = "answer_round('" + rid + "',1,'" + key + "')"
    await expect(scalar("answer_round('" + rid + "',1,'invalid')")).rejects.toThrow()
    expect(await scalar(answer)).toBe(10)
    await expect(scalar(answer)).rejects.toThrow()
    expect(await scalar("points::int from rankings(true) where username='user1'")).toBe(10)
    await db.exec("reset role;update rooms set expires=now()-interval '1 second'")
    await login(2)
    await expect(scalar(answer)).rejects.toThrow()
  } finally {
    await db.close()
  }
})
