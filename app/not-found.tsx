import Link from 'next/link'

export default function NotFound() {
  return <div className="page"><h1>ページが見つかりません</h1><p>削除されたか、共有が終わった可能性があります。</p><Link href="/">最初のページへ</Link></div>
}
