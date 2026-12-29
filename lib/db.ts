import 'server-only'
import { Pool } from 'pg'

const store = globalThis as typeof globalThis & { __pool?: Pool }

/** DATABASE_URL がなければ null。保存なしの「お試し」だけで動かすとき */
export const pool: Pool | null = process.env.DATABASE_URL
  ? (store.__pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 10_000 }))
  : null
