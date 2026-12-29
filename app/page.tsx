import Link from 'next/link'
import { Sheet } from '@/components/sheet'
import { loginMethod } from '@/lib/auth'
import { planOf, session } from '@/lib/server'
import { STARTERS } from '@/lib/starters'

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
    <div className="welcome">
      <div>
        <h1>AIエージェントに、<br />仕事の手本を渡す。</h1>
        <p>いつもの手順と注意点を書くと、Claude Codeなどで使えるskillになります。形式の間違いは、書いているそばから赤で教えます。</p>
        <Link href="/new" className="primary">skillを作る</Link>
        <p className="note">{loginMethod ? 'ログインなしで試せます。保存するときだけ、GitHubのアカウントを使います。' : 'ログインなしで作って、zipでダウンロードできます。'}</p>
      </div>
      <Sheet skill={STARTERS[0].skill} passed />
    </div>
  )
}
