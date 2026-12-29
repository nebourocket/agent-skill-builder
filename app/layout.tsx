import type { Metadata } from 'next'
import { BIZ_UDGothic, BIZ_UDPGothic, Klee_One } from 'next/font/google'
import type { ReactNode } from 'react'
import { Header } from '@/components/header'
import { SITE_URL } from '@/lib/site'
import './globals.css'

const klee = Klee_One({ weight: '600', preload: false, variable: '--klee' })
const text = BIZ_UDPGothic({ weight: ['400', '700'], preload: false, variable: '--text' })
const mono = BIZ_UDGothic({ weight: '400', preload: false, variable: '--mono' })

// 表示がログイン状態と環境変数で変わるので、どのページも事前生成しない
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'SKILL.mdを日本語で作れるAgent Skills作成ツール | てほん', template: '%s | てほん' },
  description: '質問に答えるように書くだけで、Claude Codeなどで使えるskill(SKILL.md)が作れます。形式の間違いはその場で分かり、zipでダウンロードできます。ログインなしで試せます。',
  openGraph: { type: 'website', siteName: 'てほん', locale: 'ja_JP' },
  twitter: { card: 'summary_large_image' },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja" className={`${klee.variable} ${text.variable} ${mono.variable}`}>
      <body><Header /><main>{children}</main></body>
    </html>
  )
}
