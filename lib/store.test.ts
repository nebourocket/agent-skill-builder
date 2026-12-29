import { Pool } from 'pg'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { STARTERS } from './starters'
import { createStore, MAX_VERSIONS } from './store'

const url = process.env.TEST_DATABASE_URL
const skill = STARTERS[0].skill
const edit = (title: string) => ({ ...skill, title })

// 中身を消すので、必ずテスト専用のデータベースを使う
describe.skipIf(!url)('store', () => {
  const pool = new Pool({ connectionString: url })
  const store = createStore(pool)
  beforeEach(async () => {
    await pool.query('truncate "user" cascade')
    await pool.query(`insert into "user" (id, name, email, "emailVerified") values ('a','A','a@example.com',true), ('b','B','b@example.com',true)`)
  })
  afterAll(() => pool.end())

  const create = async () => {
    const r = await store.create('a', skill)
    if (!r.ok) throw new Error(r.reason)
    return r.id
  }

  it('保存して読み戻せる', async () => {
    const id = await create()
    expect(await store.get('a', id)).toMatchObject({ content: skill, version: 1, shareId: null })
    expect(await store.list('a')).toMatchObject([{ id, name: skill.name, shared: false }])
  })

  it('他の人のskillは見ることも変えることもできない', async () => {
    const id = await create()
    expect(await store.get('b', id)).toBeNull()
    expect(await store.list('b')).toEqual([])
    expect(await store.update('b', id, 1, edit('x'))).toEqual({ ok: false, reason: 'missing' })
    expect(await store.versions('b', id)).toEqual([])
    expect(await store.versionContent('b', id, 1)).toBeNull()
    expect(await store.setShared('b', id, true)).toBeNull()
    await store.remove('b', id)
    expect(await store.get('a', id)).toMatchObject({ content: skill, shareId: null })
  })

  it('同時に保存しても片方だけ通る', async () => {
    const id = await create()
    const results = await Promise.all([store.update('a', id, 1, edit('1')), store.update('a', id, 1, edit('2'))])
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect(results.find((r) => !r.ok)).toEqual({ ok: false, reason: 'conflict' })
  })

  it('変更がなければ版を増やさず、古い版は上限で消える', async () => {
    const id = await create()
    expect(await store.update('a', id, 1, skill)).toMatchObject({ version: 1 })
    for (let v = 1; v <= MAX_VERSIONS; v++) await store.update('a', id, v, edit(String(v)))
    const versions = await store.versions('a', id)
    expect(versions).toHaveLength(MAX_VERSIONS)
    expect(versions.at(-1)?.version).toBe(2)
    expect((await store.versionContent('a', id, 2))?.title).toBe('1')
  })

  it('共有をやめるとリンクが無効になり、再開すると別のリンクになる', async () => {
    const id = await create()
    const first = (await store.setShared('a', id, true))!
    expect(await store.setShared('a', id, true)).toBe(first)
    expect(await store.getShared(first)).toEqual(skill)
    await store.setShared('a', id, false)
    expect(await store.getShared(first)).toBeNull()
    expect(await store.setShared('a', id, true)).not.toBe(first)
  })

  it('プランの上限を超えて作れない', async () => {
    const results = await Promise.all([1, 2, 3].map(() => store.create('a', skill, 2)))
    expect(results.filter((r) => r.ok)).toHaveLength(2)
    expect(await store.list('a')).toHaveLength(2)
  })

  it('不正なidでもエラーにならない', async () => {
    expect(await store.get('a', "x' or 1=1")).toBeNull()
    expect(await store.versionContent('a', await create(), NaN)).toBeNull()
  })
})
