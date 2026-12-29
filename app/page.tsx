import type { Metadata } from 'next'
import Link from 'next/link'
import { Sheet } from '@/components/sheet'
import { loginMethod } from '@/lib/auth'
import { planOf, session } from '@/lib/server'
import { SITE_URL } from '@/lib/site'
import { STARTERS } from '@/lib/starters'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const JSON_LD = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'てほん',
  url: SITE_URL,
  description: 'AIエージェント用のskill(SKILL.md)を、日本語のフォームから作れるツール',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Web',
  inLanguage: 'ja',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' },
})

const date = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium', timeZone: 'Asia/Tokyo' })

export default async function Home() {
  const s = await session()
  if (!s) return <Welcome />
  const [skills, plan] = await Promise.all([s.store.list(s.user.id), planOf(s.user.id)])
  const full = skills.length >= plan.maxSkills
  return (
    <div className="page">
      <div className="page-head">
        <h1>自分のskill</h1>
        {!full && <Link href="/new" className="primary">新しく作る</Link>}
      </div>
      {full && <p>保存できるのは{plan.maxSkills}個までです。{!plan.pro && !plan.history && <Link href="/pricing">Proでもっと保存する</Link>}</p>}
      {skills.length === 0 ? <p>まだskillがありません。ひな形を選ぶと、すぐ書き始められます。</p> : (
        <ul className="skills">
          {skills.map((k) => (
            <li key={k.id}>
              <Link href={`/skills/${k.id}`}>{k.title || k.name || '名前のないskill'}</Link>
              <p>{k.what}</p>
              <p className="meta"><span>{date.format(k.updatedAt)}に更新</span>{k.shared && <span>共有中</span>}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Welcome() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON_LD }} />
      <div className="welcome">
        <div>
          <h1>AIエージェントに、<br />仕事の手本を渡す。</h1>
          <p>いつもの手順と注意点を書くと、Claude Codeなどで使えるskillになります。形式の間違いは、書いているそばから赤で教えます。</p>
          <Link href="/new" className="primary">skillを作る</Link>
          <p className="note">{loginMethod ? 'ログインなしで試せます。保存するときだけ、GitHubのアカウントを使います。' : 'ログインなしで作って、zipでダウンロードできます。'}</p>
        </div>
        <Sheet skill={STARTERS[0].skill} passed />
      </div>
      <div className="page prose">
        <h2>skillとは</h2>
        <p>AIエージェントに仕事の手順を教えるためのフォルダです。中に<code>SKILL.md</code>という文書を置くと、エージェントが必要な場面で読み、そのとおりに作業します。同じ説明を毎回書かずに済みます。</p>
        <h2>「てほん」でできること</h2>
        <ul>
          <li>何をするか、いつ使うか、手順、例、注意点の欄を埋めると、<code>SKILL.md</code>ができます。</li>
          <li>名前の付け方や文字数など、Agent Skillsの決まりに合っているかを確認します。</li>
          <li>参考資料、スクリプト、ひな形を一緒に入れて、zipでダウンロードできます。</li>
        </ul>
        <p>書き方のこつと置き場所は、<Link href="/guide">SKILL.mdの書き方と置き場所</Link>で説明しています。</p>
      </div>
    </>
  )
}
