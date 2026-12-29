import type { Metadata } from 'next'
import { BIZ_UDGothic, BIZ_UDPGothic, Klee_One } from 'next/font/google'
import type { ReactNode } from 'react'
import { Header } from '@/components/header'
import './globals.css'

const klee = Klee_One({ weight: '600', preload: false, variable: '--klee' })
const text = BIZ_UDPGothic({ weight: ['400', '700'], preload: false, variable: '--text' })
const mono = BIZ_UDGothic({ weight: '400', preload: false, variable: '--mono' })

// 表示がログイン状態と環境変数で変わるので、どのページも事前生成しない
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: { default: 'てほん | エージェントのskillを作る', template: '%s | てほん' },
  description: '質問に答えるように書くだけで、AIエージェント用のskill(SKILL.md)が作れます。',
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja" className={`${klee.variable} ${text.variable} ${mono.variable}`}>
      <body><Header /><main>{children}</main></body>
    </html>
  )
}
