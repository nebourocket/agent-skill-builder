# てほん

質問に答えるように書くだけで、AIエージェント用のskill(`SKILL.md`)を作れるweb appです。AIのAPIは使いません。

- 書いた内容を[Agent Skillsの仕様](https://agentskills.io/specification)に照らして確認し、直すところを示します
- 参考資料、スクリプト、ひな形を同梱して、zipでダウンロードできます
- GitHubでログインすると、保存、履歴、共有リンクが使えます
- Stripeを設定すると、有料のProプランが加わります

できたzipは、展開したフォルダを `~/.claude/skills/` に置くとClaude Codeで使えます。

## 手元で動かす

Node.js 22以上とPostgreSQLが必要です。

```bash
npm install
cp .env.example .env.local   # DATABASE_URL と BETTER_AUTH_SECRET を入れる
npm run migrate
npm run dev
```

GitHubログインを設定していない開発環境では、開発用アカウントでログインできます。`DATABASE_URL` が空なら、保存のない「お試し」として動きます。

`migrate` は環境変数だけを読みます。`.env.local` を使う場合は `node --env-file=.env.local scripts/migrate.mjs` としてください。

## 確認

```bash
npm run typecheck
TEST_DATABASE_URL=postgres://localhost/skills_test npm test
```

`TEST_DATABASE_URL` には、消えてもよい専用のデータベースを指定してください(テストが中身を消します)。先に同じデータベースへ `npm run migrate` が必要です。

## 公開

1. PostgreSQLを用意し、`DATABASE_URL` を設定する。ビルド時にテーブルが作られます
2. `BETTER_AUTH_SECRET`(32文字以上の乱数)と `BETTER_AUTH_URL`(公開URL)を設定する
3. GitHubのOAuth Appを作り、`GITHUB_CLIENT_ID` と `GITHUB_CLIENT_SECRET` を設定する。コールバックURLは `<公開URL>/api/auth/callback/github`

## 有料プラン

| | 無料 | Pro |
| --- | --- | --- |
| 作成、確認、zip、共有 | 使える | 使える |
| 保存できるskill | 3個 | 200個 |
| 履歴の表示と復元 | なし | 50回分 |

範囲は `lib/plan.ts` と `lib/store.ts`、価格はStripe側で決めます。Stripeを設定しない間は、全員が全機能を無料で使えます。

1. Stripeのサンドボックスで、Proの商品と定期の価格を作り、`STRIPE_PRICE_ID` に入れる
2. 制限付きキーを作り、`STRIPE_SECRET_KEY` に入れる。必要な権限は、Customers・Checkout Sessions・Customer portal の書き込みと、Subscriptions・Prices の読み取り
3. カスタマーポータルの設定を保存し、解約と支払い方法の変更を有効にする
4. Webhookの送信先を `<公開URL>/api/stripe/webhook` にして、署名シークレットを `STRIPE_WEBHOOK_SECRET` に入れる。イベントは次の7つ
   - `checkout.session.completed` / `checkout.session.async_payment_succeeded`
   - `customer.subscription.created` / `.updated` / `.deleted`
   - `invoice.paid` / `invoice.payment_failed`

本番のキーでは、特定商取引法の表記に使う `SELLER_*` の4つがそろうまで課金は有効になりません。返金や不審請求への対応は自動化していないので、Stripeの管理画面で返金するときは、契約の解約も行ってください。
