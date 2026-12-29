import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Editor } from '@/components/editor'
import { ShareAndDelete } from '@/components/share'
import { loginMethod } from '@/lib/auth'
import { billing, session } from '@/lib/server'

export const metadata: Metadata = { title: 'skillを編集', robots: { index: false } }

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const s = await session()
  if (!s) redirect('/')
  const saved = await s.store.get(s.user.id, (await params).id)
  if (!saved) notFound()
  return (
    <Editor key={saved.id} id={saved.id} version={saved.version} initial={saved.content} loggedIn loginMethod={loginMethod} billing={Boolean(billing)}>
      <section className="group">
        <h2>履歴</h2>
        <p>保存するたびに記録しています。</p>
        <Link href={`/skills/${saved.id}/history`} className="button">履歴を見る</Link>
      </section>
      <ShareAndDelete id={saved.id} initialShareId={saved.shareId} />
    </Editor>
  )
}
