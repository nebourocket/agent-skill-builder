import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { billing, priceText, seller } from '@/lib/server'

export const metadata: Metadata = { title: '特定商取引法に基づく表記' }

export default async function Legal() {
  if (!billing) notFound()
  const rows = [
    ['販売業者', seller.name], ['所在地', seller.address], ['電話番号', seller.phone], ['メールアドレス', seller.email],
    ['販売価格', `${await priceText()}`],
    ['商品代金以外の必要料金', 'インターネット接続にかかる通信料'],
    ['支払い方法', '申し込み画面に表示される方法(クレジットカードなど)'],
    ['支払い時期', '申し込み時。以後、解約するまで契約期間ごとに自動で更新'],
    ['提供時期', '支払いの確認後すぐ'],
    ['解約と返金', '料金ページからいつでも解約でき、支払い済みの期間が終わるまで使えます。サービスの性質上、支払い後の返金は原則として行いません。'],
  ]
  return (
    <div className="page">
      <h1>特定商取引法に基づく表記</h1>
      <table><tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v || '未設定'}</td></tr>)}</tbody></table>
    </div>
  )
}
