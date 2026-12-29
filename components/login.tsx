'use client'
import { createAuthClient } from 'better-auth/react'
import { useState } from 'react'

const client = createAuthClient()
export type LoginMethod = 'github' | 'dev' | null

export function LoginButton({ method, next = '/', label = 'GitHubでログイン', className = 'button' }: { method: LoginMethod; next?: string; label?: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  if (!method) return null

  async function login() {
    setState('busy')
    const { error } = method === 'github'
      ? await client.signIn.social({ provider: 'github', callbackURL: next })
      : await devLogin()
    if (error) setState('failed')
    else if (method === 'dev') location.assign(next)
  }
  return (
    <>
      <button type="button" className={className} disabled={state === 'busy'} onClick={login}>
        {method === 'dev' ? '開発用アカウントでログイン' : label}
      </button>
      {state === 'failed' && <span role="alert" className="red">ログインできませんでした。もう一度押してください。</span>}
    </>
  )
}

async function devLogin() {
  const user = { email: 'dev@example.com', password: 'dev-password' }
  const signIn = await client.signIn.email(user)
  return signIn.error ? client.signUp.email({ ...user, name: '開発用' }) : signIn
}

export function LogoutButton() {
  return (
    <button type="button" className="text" onClick={async () => { await client.signOut(); location.assign('/') }}>ログアウト</button>
  )
}
