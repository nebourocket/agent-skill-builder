import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { restoreVersion } from '@/app/actions'
import { Sheet } from '@/components/sheet'
import { planOf, session } from '@/lib/server'
import { MAX_VERSIONS } from '@/lib/store'

export const metadata: Metadata = { title: '履歴', robots: { index: false } }
const time = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tokyo' })

export default async function History({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ v?: string }> }) {
  const s = await session()
  if (!s) redirect('/')
  const { id } = await params
  const versions = await s.store.versions(s.user.id, id)
  if (!versions.length) notFound()

  if (!(await planOf(s.user.id)).history) {
    return (
      <div className="page">
        <h1>履歴</h1>
        <p>履歴の表示と復元はProの機能です。これまでの{versions.length}回分の保存も、加入するとすぐ見られます。</p>
        <div className="row"><Link href="/pricing" className="primary">Proを見る</Link><Link href={`/skills/${id}`}>編集に戻る</Link></div>
      </div>
    )
  }

  const selected = Number((await searchParams).v ?? versions[0].version)
  const content = await s.store.versionContent(s.user.id, id, selected)
  if (!content) notFound()
  return (
    <div className="page">
      <h1>履歴</h1>
      <p>新しいほうから{MAX_VERSIONS}回分を残しています。<Link href={`/skills/${id}`}>編集に戻る</Link></p>
      <div className="history">
        <ol>
          {versions.map((v, i) => (
            <li key={v.version}><Link href={`?v=${v.version}`} aria-current={v.version === selected ? 'true' : undefined}>{time.format(v.createdAt)}{i === 0 && '(最新)'}</Link></li>
          ))}
        </ol>
        <div>
          <Sheet key={selected} skill={content} />
          {selected !== versions[0].version && (
            <form action={restoreVersion.bind(null, id, selected)}>
              <button className="primary">この内容に戻す</button>
              <p className="note">いまの内容も履歴に残ります。</p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
