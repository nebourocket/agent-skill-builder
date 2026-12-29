import type { Metadata } from 'next'
import { Editor } from '@/components/editor'
import { loginMethod } from '@/lib/auth'
import { billing, session } from '@/lib/server'
import { emptySkill } from '@/lib/skill'

export const metadata: Metadata = {
  title: 'skillを作る',
  description: 'フォームに書くだけでSKILL.mdが組み上がります。3種類のひな形から始められ、ログインなしでzipをダウンロードできます。',
  alternates: { canonical: '/new' },
}

export default async function New() {
  return <Editor id={null} version={0} initial={emptySkill()} loggedIn={Boolean(await session())} loginMethod={loginMethod} billing={Boolean(billing)} />
}
