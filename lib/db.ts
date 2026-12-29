import 'server-only'
import { Pool } from 'pg'

const store = globalThis as typeof globalThis & { __pool?: Pool }

// Neon の接続文字列は sslmode=require。pg の今の動作(証明書も検証する)を明示して、将来の版でも変わらないようにする
const url = process.env.DATABASE_URL?.replace('sslmode=require', 'sslmode=verify-full')

/** DATABASE_URL がなければ null。保存なしの「お試し」だけで動かすとき */
export const pool: Pool | null = url
  ? (store.__pool ??= new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 }))
  : null
