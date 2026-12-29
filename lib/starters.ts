import type { Skill } from './skill'

export const STARTERS: { id: string; label: string; skill: Skill }[] = [
  {
    id: 'summary',
    label: '文章をまとめる',
    skill: {
      name: 'meeting-notes',
      title: '議事録の作成',
      what: '会議の文字起こしやメモから、決定事項と宿題がひと目で分かる議事録を作る。',
      when: '会議、打ち合わせ、文字起こし、議事録という言葉が出たときや、会話の記録を渡されたときに使う。',
      steps: [
        '記録を最後まで読み、決定したこと、宿題、結論が出なかったことに分ける。',
        '宿題には担当者と期限を付ける。記録にないときは推測せず「未定」と書く。',
        '例の形式で議事録を書く。',
      ],
      examples: [{
        input: '田中: 資料は金曜までに直します\n佐藤: では公開は来週の月曜で',
        output: '決定事項\n- 公開は来週の月曜\n\n宿題\n- 資料の修正(田中、金曜まで)',
      }],
      notes: '- 発言にないことを補わない。\n- 雑談は載せない。',
      files: [],
    },
  },
  {
    id: 'review',
    label: '決まりに沿って確認する',
    skill: {
      name: 'copy-check',
      title: '原稿の表記チェック',
      what: '日本語の原稿が社内の表記ルールに沿っているかを確認し、直し方と理由を一覧にする。',
      when: '原稿、記事、お知らせ文の校正や表記ゆれの確認を頼まれたときに使う。',
      steps: [
        'references/style-guide.md を読む。',
        '原稿を頭から確認し、ルールに合わない箇所をすべて書き出す。',
        '箇所ごとに、元の文、直した文、当てはまるルールを並べる。',
        'ルールにない気になる点は、別の見出しに分けて提案する。',
      ],
      examples: [],
      notes: '- 頼まれるまで原稿そのものは書き換えない。',
      files: [{
        folder: 'references', name: 'style-guide.md', when: '確認を始める前に必ず読む',
        content: '# 表記ルール\n\n- 「出来る」は「できる」と書く。\n- 数字は半角にする。\n- 1文は60文字までを目安にする。\n',
      }],
    },
  },
  {
    id: 'document',
    label: '決まった形式で書く',
    skill: {
      name: 'weekly-report',
      title: '週報の作成',
      what: '箇条書きのメモから、決まった形式の週報を作る。',
      when: '週報、今週のまとめ、進捗報告を頼まれたときに使う。',
      steps: [
        '今週やったこと、来週やること、困っていることをメモから拾う。足りない項目は質問する。',
        'assets/report.md の形式に当てはめる。',
        '各項目は、結果から先に1文で書く。',
      ],
      examples: [],
      notes: '- 数字はメモにあるものだけを使う。',
      files: [{
        folder: 'assets', name: 'report.md', when: '週報を書くときの形式として使う',
        content: '# 週報(期間)\n\n## 今週やったこと\n\n## 来週やること\n\n## 困っていること\n',
      }],
    },
  },
]
