import { randomBytes } from 'node:crypto'
import type { Pool } from 'pg'
import { skillSchema, type Skill } from './skill'

export const MAX_SKILLS = 200
export const MAX_VERSIONS = 50
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export interface SavedSkill { id: string; content: Skill; version: number; shareId: string | null; updatedAt: Date }
export type SaveResult =
  | { ok: true; id: string; version: number }
  | { ok: false; reason: 'conflict' | 'missing' | 'limit' }

/** どの操作も userId で絞り、他の人のskillは「ない」ものとして扱う */
export function createStore(pool: Pool) {
  async function tx<T>(run: (q: Pool['query']) => Promise<T>): Promise<T> {
    const client = await pool.connect()
    try {
      await client.query('begin')
      const result = await run(client.query.bind(client) as Pool['query'])
      await client.query('commit')
      return result
    } catch (error) {
      await client.query('rollback')
      throw error
    } finally {
      client.release()
    }
  }

  const row = (r: Record<string, any>): SavedSkill => ({
    id: r.id, content: skillSchema.parse(r.content), version: r.version, shareId: r.share_id, updatedAt: r.updated_at,
  })

  return {
    async list(userId: string) {
      const { rows } = await pool.query(
        `select id, content->>'name' as name, content->>'title' as title, content->>'what' as what,
                share_id is not null as shared, updated_at as "updatedAt"
         from skills where user_id = $1 order by updated_at desc`, [userId])
      return rows as { id: string; name: string; title: string; what: string; shared: boolean; updatedAt: Date }[]
    },

    async get(userId: string, id: string) {
      if (!UUID.test(id)) return null
      const { rows } = await pool.query('select * from skills where id = $1 and user_id = $2', [id, userId])
      return rows[0] ? row(rows[0]) : null
    },

    async create(userId: string, content: Skill, max = MAX_SKILLS): Promise<SaveResult> {
      return tx(async (q) => {
        // 同じ人の作成を直列にして、上限を正しく数える
        await q('select 1 from "user" where id = $1 for update', [userId])
        const { rows: [{ count }] } = await q('select count(*)::int as count from skills where user_id = $1', [userId])
        if (count >= max) return { ok: false, reason: 'limit' }
        const { rows: [{ id }] } = await q('insert into skills (user_id, content) values ($1, $2) returning id', [userId, JSON.stringify(content)])
        await q('insert into skill_versions (skill_id, version, content) values ($1, 1, $2)', [id, JSON.stringify(content)])
        return { ok: true, id, version: 1 }
      })
    },

    /** baseVersion は編集を始めた時点の版。別の画面で先に保存されていたら上書きしない */
    async update(userId: string, id: string, baseVersion: number, content: Skill): Promise<SaveResult> {
      if (!UUID.test(id)) return { ok: false, reason: 'missing' }
      return tx(async (q) => {
        const { rows: [current] } = await q('select version, content = $3::jsonb as same from skills where id = $1 and user_id = $2 for update', [id, userId, JSON.stringify(content)])
        if (!current) return { ok: false, reason: 'missing' }
        if (current.version !== baseVersion) return { ok: false, reason: 'conflict' }
        if (current.same) return { ok: true, id, version: baseVersion }
        const version = baseVersion + 1
        await q('update skills set content = $2, version = $3, updated_at = now() where id = $1', [id, JSON.stringify(content), version])
        await q('insert into skill_versions (skill_id, version, content) values ($1, $2, $3)', [id, version, JSON.stringify(content)])
        await q('delete from skill_versions where skill_id = $1 and version <= $2', [id, version - MAX_VERSIONS])
        return { ok: true, id, version }
      })
    },

    async remove(userId: string, id: string) {
      if (!UUID.test(id)) return
      await pool.query('delete from skills where id = $1 and user_id = $2', [id, userId])
    },

    async versions(userId: string, id: string) {
      if (!UUID.test(id)) return []
      const { rows } = await pool.query(
        `select v.version, v.created_at as "createdAt" from skill_versions v join skills s on s.id = v.skill_id
         where s.id = $1 and s.user_id = $2 order by v.version desc`, [id, userId])
      return rows as { version: number; createdAt: Date }[]
    },

    async versionContent(userId: string, id: string, version: number): Promise<Skill | null> {
      if (!UUID.test(id) || !Number.isSafeInteger(version) || version > 2 ** 31 - 1) return null
      const { rows } = await pool.query(
        `select v.content from skill_versions v join skills s on s.id = v.skill_id
         where s.id = $1 and s.user_id = $2 and v.version = $3`, [id, userId, version])
      return rows[0] ? skillSchema.parse(rows[0].content) : null
    },

    /** 共有をやめてから再開すると、前のリンクは使えないまま新しいリンクになる */
    async setShared(userId: string, id: string, shared: boolean): Promise<string | null> {
      if (!UUID.test(id)) return null
      const { rows } = await pool.query(
        `update skills set share_id = case when $3 then coalesce(share_id, $4) end
         where id = $1 and user_id = $2 returning share_id`,
        [id, userId, shared, randomBytes(12).toString('base64url')])
      return rows[0]?.share_id ?? null
    },

    async getShared(shareId: string): Promise<Skill | null> {
      const { rows } = await pool.query('select content from skills where share_id = $1', [shareId])
      return rows[0] ? skillSchema.parse(rows[0].content) : null
    },
  }
}
