'use client'
import { useState, useTransition } from 'react'
import { deleteSkill, setShared } from '@/app/actions'

export function ShareAndDelete({ id, initialShareId }: { id: string; initialShareId: string | null }) {
  const [shareId, setShareId] = useState(initialShareId)
  const [copied, setCopied] = useState(false)
  const [pending, start] = useTransition()
  const toggle = (shared: boolean) => start(async () => { setCopied(false); setShareId(await setShared(id, shared)) })

  return (
    <section className="group">
      <h2>共有</h2>
      {shareId ? (
        <>
          <p>リンクを知っている人は誰でも、最後に保存した内容を見てダウンロードできます。</p>
          <div className="row">
            <button type="button" className="button" onClick={async () => {
              const link = `${location.origin}/s/${shareId}`
              try { await navigator.clipboard.writeText(link); setCopied(true) } catch { prompt('このリンクをコピーしてください', link) }
            }}>{copied ? 'コピーしました' : 'リンクをコピー'}</button>
            <a href={`/s/${shareId}`} target="_blank">共有ページを見る</a>
            <button type="button" className="text" disabled={pending} onClick={() => toggle(false)}>共有をやめる</button>
          </div>
        </>
      ) : (
        <>
          <p>いまは自分だけが見られます。</p>
          <button type="button" className="button" disabled={pending} onClick={() => toggle(true)}>共有リンクを作る</button>
        </>
      )}
      <button type="button" className="text red" disabled={pending} onClick={() => {
        if (confirm('このskillを履歴ごと削除しますか? 元には戻せません。')) {
          window.dispatchEvent(new Event('skill-deleted'))
          start(() => deleteSkill(id))
        }
      }}>このskillを削除</button>
    </section>
  )
}
