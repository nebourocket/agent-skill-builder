import type { Metadata } from 'next'
import Link from 'next/link'
import { Sheet } from '@/components/sheet'
import { STARTERS } from '@/lib/starters'

export const metadata: Metadata = {
  title: 'SKILL.mdの書き方と置き場所',
  description: 'Agent Skillsの「SKILL.md」の書き方を、日本語の例つきで説明します。nameとdescriptionの決まり、手順の書き方、追加ファイルの分け方、Claude Codeでの置き場所まで。',
  alternates: { canonical: '/guide' },
}

export default function Guide() {
  return (
    <article className="page prose">
      <h1>SKILL.mdの書き方と置き場所</h1>
      <p>skill(Agent Skills)は、AIエージェントに仕事の手順を教えるためのフォルダです。中心になるのが<code>SKILL.md</code>という1つの文書で、エージェントは必要な場面になるとこれを読み、書かれたとおりに作業します。</p>
      <Link href="/new" className="primary">skillを作る</Link>

      <h2>全体の形</h2>
      <p>先頭の<code>---</code>で囲んだ部分に名前と説明を、その下に手順をMarkdownで書きます。</p>
      <Sheet skill={STARTERS[0].skill} />

      <h2>nameの決まり</h2>
      <ul>
        <li>64文字までの、小文字の英字、数字、ハイフンだけで書きます。日本語や空白は使えません。</li>
        <li>ハイフンは、先頭と末尾に置くことも、2つ続けることもできません。</li>
        <li><code>SKILL.md</code>を入れるフォルダと同じ名前にします。</li>
      </ul>

      <h2>descriptionには「何をするか」と「いつ使うか」</h2>
      <p>エージェントは、まずdescriptionだけを見て、そのskillを使うかどうかを決めます。「議事録を作る」だけでは、使う場面が伝わりません。「会議の文字起こしを渡されたときに使う」のように、頼まれるときの言葉を入れます。長さは1024文字までです。</p>

      <h2>手順は、迷う場面の決め方まで書く</h2>
      <ul>
        <li>1つの手順には、1つの作業だけを書きます。</li>
        <li>情報が足りないときにどうするかを決めておきます。例: 担当者が分からなければ「未定」と書く。</li>
        <li>仕上がりの見本を1つ付けると、形式がそろいます。</li>
        <li>してはいけないことは、注意点としてまとめます。</li>
      </ul>

      <h2>長くなったら、ファイルを分ける</h2>
      <p>本文は500行までが目安です。いつも必要ではない内容は別のファイルにして、「いつ読むか」を本文に書きます。</p>
      <table>
        <thead><tr><th scope="col">フォルダ</th><th scope="col">入れるもの</th></tr></thead>
        <tbody>
          <tr><th scope="row"><code>references/</code></th><td>規約や詳しい説明など、必要なときだけ読む資料</td></tr>
          <tr><th scope="row"><code>scripts/</code></th><td>決まった処理を実行するプログラム</td></tr>
          <tr><th scope="row"><code>assets/</code></th><td>成果物にそのまま使うひな形や素材</td></tr>
        </tbody>
      </table>

      <h2>Claude Codeでの置き場所</h2>
      <p>自分のすべての作業で使うなら<code>~/.claude/skills/</code>、1つのプロジェクトだけで使うなら、そのプロジェクトの<code>.claude/skills/</code>に、フォルダごと置きます。<code>meeting-notes</code>なら<code>~/.claude/skills/meeting-notes/SKILL.md</code>になります。</p>

      <h2>「てほん」で作る</h2>
      <p>質問に答えるように欄を埋めると、<code>SKILL.md</code>が組み上がります。上に書いた決まりは自動で確認され、できたフォルダはzipでダウンロードできます。形式のくわしい定義は、<a href="https://agentskills.io/specification">Agent Skillsの仕様</a>にあります。</p>
      <Link href="/new" className="primary">skillを作る</Link>
    </article>
  )
}
