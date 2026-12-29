import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { openPortal, startCheckout } from '@/app/actions'
import { LoginButton } from '@/components/login'
import { loginMethod } from '@/lib/auth'
import { FREE_SKILLS, isActive } from '@/lib/plan'
import { billing, priceText, session } from '@/lib/server'
import { MAX_SKILLS, MAX_VERSIONS } from '@/lib/store'

export const metadata: Metadata = { title: '料金' }
const day = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'long', timeZone: 'Asia/Tokyo' })

export default async function Pricing({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  if (!billing) notFound()
  const [s, price, { done }] = await Promise.all([session(), priceText(), searchParams])
  const status = s && (await billing.status(s.user.id))
  const pro = isActive(status?.status)
  return (
    <div className="page">
      <h1>料金</h1>
      {done && (pro ? <p role="status">Proに加入しました。すべての機能が使えます。</p> : <p role="status">支払いを確認しています。少し待ってから、このページを読み込み直してください。</p>)}
      <table>
        <thead><tr><th scope="col">できること</th><th scope="col">無料</th><th scope="col">Pro({price})</th></tr></thead>
        <tbody>
          <tr><th scope="row">作成、確認、zipダウンロード、共有</th><td>使える</td><td>使える</td></tr>
          <tr><th scope="row">保存できるskill</th><td>{FREE_SKILLS}個</td><td>{MAX_SKILLS}個</td></tr>
          <tr><th scope="row">履歴の表示と復元</th><td>なし</td><td>{MAX_VERSIONS}回分</td></tr>
        </tbody>
      </table>
      {!s ? <LoginButton method={loginMethod} next="/pricing" label="GitHubでログインして申し込む" className="primary" />
        : pro ? (
          <form action={openPortal}>
            {status?.status === 'past_due' && <p className="red">支払いが確認できていません。支払い方法を確かめてください。</p>}
            {status?.cancelAt && <p>解約の手続き済みです。{day.format(status.cancelAt)}まで使えます。</p>}
            <button className="primary">支払い方法の変更・解約</button>
          </form>
        ) : <form action={startCheckout}><button className="primary">Proに申し込む</button></form>}
      <p className="note">解約するまで自動で更新されます。解約しても保存済みのskillは消えず、編集も続けられます。<Link href="/legal" className="nowrap">特定商取引法に基づく表記</Link></p>
    </div>
  )
}
