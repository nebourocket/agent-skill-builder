// migrations/*.sql を番号順に、まだのものだけ適用する
import { readdir, readFile } from 'node:fs/promises'
import pg from 'pg'

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
if (!url) {
  console.log('DATABASE_URL がないので、マイグレーションを飛ばします。')
  process.exit(0)
}

const dir = new URL('../migrations/', import.meta.url)
const client = new pg.Client({ connectionString: url.replace('sslmode=require', 'sslmode=verify-full') })
await client.connect()
try {
  await client.query('begin')
  // 同時にビルドが走っても、1つずつ適用する
  await client.query('select pg_advisory_xact_lock(724001)')
  await client.query('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())')
  const { rows } = await client.query('select name from schema_migrations')
  const done = new Set(rows.map((r) => r.name))
  for (const name of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue
    await client.query(await readFile(new URL(name, dir), 'utf8'))
    await client.query('insert into schema_migrations (name) values ($1)', [name])
    console.log(`適用: ${name}`)
  }
  await client.query('commit')
} catch (error) {
  await client.query('rollback')
  throw error
} finally {
  await client.end()
}
