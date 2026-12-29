import Link from 'next/link'
import { loginMethod } from '@/lib/auth'
import { billing, session } from '@/lib/server'
import { LoginButton, LogoutButton } from './login'

export async function Header() {
  const s = await session()
  return (
    <header className="site-header">
      <Link href="/" className="wordmark">てほん</Link>
      <nav>
        {s && <Link href="/">自分のskill</Link>}
        <Link href="/guide">書き方</Link>
        {billing && <Link href="/pricing">料金</Link>}
        {s ? <LogoutButton /> : <LoginButton method={loginMethod} className="text" />}
      </nav>
    </header>
  )
}
