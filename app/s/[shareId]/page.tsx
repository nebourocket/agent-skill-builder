import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { SharedActions } from '@/components/shared-actions'
import { Sheet } from '@/components/sheet'
import { store } from '@/lib/server'
import { canExport, description } from '@/lib/skill'

type Props = { params: Promise<{ shareId: string }> }
const load = cache(async (shareId: string) => (await store?.getShared(shareId)) ?? null)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const skill = await load((await params).shareId)
  // リンクを知っている人だけに見せるため、検索には載せない
  return { title: skill?.title || skill?.name || '共有されたskill', robots: { index: false } }
}

export default async function Shared({ params }: Props) {
  const skill = await load((await params).shareId)
  if (!skill) notFound()
  return (
    <div className="page">
      <h1>{skill.title || skill.name || '名前のないskill'}</h1>
      <p>{description(skill)}</p>
      <p className="red">共有されたskillです。使う前に、手順{skill.files.some((f) => f.folder === 'scripts') && 'とスクリプト'}の中身を確かめてください。</p>
      <SharedActions skill={skill} canExport={canExport(skill)} />
      <Sheet skill={skill} />
    </div>
  )
}
