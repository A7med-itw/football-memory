import { it, expect } from 'vitest'
import { database, uid } from './postgres'

it('scopes registration and renames to the active user and returns names only', async () => {
  const { db, login } = await database()
  const rename = (name: string) => db.query('select set_username($1)', [name])
  const search = async (prefix: string) =>
    (await db.query('select * from search_profiles($1)', [prefix])).rows
  try {
    await login(0)
    await expect(rename('abc')).rejects.toThrow()
    await expect(search('abc')).rejects.toThrow()
    await login(1)
    await expect(rename('a!')).rejects.toThrow()
    await rename(' Ace_11 ')
    const old = await db.query('select code from profiles')
    await login(2)
    await expect(rename('ace_11')).rejects.toThrow()
    await rename('ace22')
    expect(await search('ac')).toEqual([{ username: 'ace_11' }])
    expect(await search('a')).toEqual([])
    expect(await search('a_')).toEqual([])
    expect(await search('ACE_')).toEqual([{ username: 'ace_11' }])
    await db.query("select connect_friend('ace_11')")
    await login(1)
    await rename('ace_33')
    expect((await db.query('select code from profiles')).rows).toEqual(old.rows)
    await login(2)
    expect((await db.query('select username from contacts()')).rows).toEqual([
      { username: 'ace_33' },
    ])
    await db.exec("reset role; update profiles set suspended=true where id='" + uid(1) + "'")
    await login(1)
    await expect(rename('newname')).rejects.toThrow()
    await expect(search('ac')).rejects.toThrow()
    await login(2)
    expect(await search('ac')).toEqual([])
  } finally {
    await db.close()
  }
})
