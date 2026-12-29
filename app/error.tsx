'use client'
export default function ErrorPage() {
  return <div className="page"><h1>表示できませんでした</h1><p>しばらくしてから、読み込み直してください。</p><button type="button" className="primary" onClick={() => location.reload()}>読み込み直す</button></div>
}
