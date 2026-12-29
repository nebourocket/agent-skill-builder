import 'server-only'
import { betterAuth } from 'better-auth'
import { headers } from 'next/headers'
import { pool } from './db'

const github = process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
  ? { clientId: process.env.GITHUB_CLIENT_ID, clientSecret: process.env.GITHUB_CLIENT_SECRET }
  : null

/** GitHub OAuth App がなくても手元で試せるように。本番ビルドでは必ず無効になる */
export const devLogin = process.env.NODE_ENV === 'development' && Boolean(pool)

export const auth = pool && process.env.BETTER_AUTH_SECRET
  ? betterAuth({
      database: pool,
      socialProviders: github ? { github } : {},
      emailAndPassword: { enabled: devLogin },
      // GitHubのトークンはログイン後に使わない。万一の漏えいに備えて暗号化しておく
      account: { encryptOAuthTokens: true },
    })
  : null

/** ログインを使えるか。使えないときは「お試し」だけ案内する */
export const loginMethod: 'github' | 'dev' | null = !auth ? null : github ? 'github' : devLogin ? 'dev' : null

export async function currentUser() {
  const session = await auth?.api.getSession({ headers: await headers() })
  return session ? { id: session.user.id, name: session.user.name, email: session.user.email } : null
}
