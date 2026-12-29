import { stringify } from 'yaml'
import { z } from 'zod'

export const FOLDERS = {
  references: { label: '参考資料', hint: '必要なときだけ読ませたい詳しい説明や規約' },
  scripts: { label: 'スクリプト', hint: '決まった処理を実行するプログラム' },
  assets: { label: 'ひな形', hint: '成果物にそのまま使うテンプレートなど' },
} as const
export type Folder = keyof typeof FOLDERS

export const LIMITS = { files: 20, totalChars: 400_000 }

const text = (max: number) => z.string().max(max)
export const skillSchema = z.object({
  name: text(200),
  title: text(200),
  what: text(4000),
  when: text(4000),
  steps: z.array(text(20_000)).max(100),
  examples: z.array(z.object({ input: text(20_000), output: text(20_000) })).max(50),
  notes: text(50_000),
  files: z.array(z.object({
    folder: z.enum(['references', 'scripts', 'assets']),
    name: text(200),
    when: text(1000),
    content: text(LIMITS.totalChars),
  })).max(LIMITS.files),
}).refine((s) => JSON.stringify(s).length <= LIMITS.totalChars * 2 && size(s) <= LIMITS.totalChars, '内容が大きすぎます')
export type Skill = z.infer<typeof skillSchema>
export type SkillFile = Skill['files'][number]

function size(s: { steps: string[]; examples: { input: string; output: string }[]; notes: string; files: { content: string }[] }) {
  return [...s.steps, ...s.examples.flatMap((e) => [e.input, e.output]), s.notes, ...s.files.map((f) => f.content)]
    .reduce((n, t) => n + t.length, 0)
}

export const emptySkill = (): Skill => ({
  name: '', title: '', what: '', when: '', steps: [''], examples: [], notes: '', files: [],
})

export const filePath = (f: Pick<SkillFile, 'folder' | 'name'>) => `${f.folder}/${f.name}`

const join = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(' ').replace(/\s+/g, ' ')
export const description = (s: Skill) => join(s.what, s.when)

const indent = (t: string, by: string) => t.trim().split('\n').map((l, i) => (i && l ? by + l : l)).join('\n')

/** 中に ``` があっても壊れない長さの囲みでくるむ */
function fence(t: string) {
  const longest = Math.max(2, ...[...t.matchAll(/`+/g)].map((m) => m[0].length))
  const mark = '`'.repeat(longest + 1)
  return `${mark}\n${t.trim()}\n${mark}`
}

export function renderSkillMd(s: Skill): string {
  const front = stringify({ name: s.name.trim(), description: description(s) }, { lineWidth: 0 })
  const steps = s.steps.filter((x) => x.trim())
  const examples = s.examples.filter((x) => (x.input + x.output).trim())
  const files = s.files.filter((f) => f.name.trim())
  const blocks = [
    `# ${(s.title.trim() || s.name.trim() || '名前のないskill').replace(/\s+/g, ' ')}`,
    steps.length && `## 手順\n\n${steps.map((x, i) => `${i + 1}. ${indent(x, ' '.repeat(`${i + 1}. `.length))}`).join('\n')}`,
    examples.length && `## 例\n\n${examples.map((x, i) =>
      [`### 例${i + 1}`, x.input.trim() && `入力:\n\n${fence(x.input)}`, x.output.trim() && `出力:\n\n${fence(x.output)}`].filter(Boolean).join('\n\n'),
    ).join('\n\n')}`,
    s.notes.trim() && `## 注意点\n\n${s.notes.trim()}`,
    files.length && `## 追加ファイル\n\n${files.map((f) =>
      `- [${filePath(f)}](${filePath(f)})${f.when.trim() && `: ${f.when.trim().replace(/\s+/g, ' ')}`}`,
    ).join('\n')}`,
  ]
  return `---\n${front}---\n\n${blocks.filter(Boolean).join('\n\n')}\n`
}

export interface Check { level: 'error' | 'warning'; field: string; message: string }

const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/
const FILE = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/

/** error は動かない原因になるもの、warning は使われにくくなるもの */
export function checkSkill(s: Skill): Check[] {
  const out: Check[] = []
  const add = (level: Check['level'], field: string, message: string) => out.push({ level, field, message })
  const name = s.name.trim()

  if (!name) add('error', 'name', '名前を入れてください。')
  else if (name.length > 64) add('error', 'name', `名前は64文字までです。いまは${name.length}文字あります。`)
  else if (!NAME.test(name)) add('error', 'name', '名前に使えるのは、小文字の英字・数字と、間をつなぐハイフン1つです。例: meeting-notes')
  else if (/claude|anthropic/.test(name)) add('warning', 'name', '名前に claude や anthropic が入っていると、Claudeでは登録できません。')

  const desc = description(s)
  if (!s.what.trim()) add('error', 'what', '何をするskillかを書いてください。')
  if (!s.when.trim()) add('warning', 'when', 'いつ使うかを書くと、必要な場面で呼び出されやすくなります。')
  if (desc.length > 1024) add('error', 'what', `「何をするか」と「いつ使うか」は合わせて1024文字までです。いまは${desc.length}文字あります。`)
  else if (s.what.trim() && desc.length < 30) add('warning', 'what', '説明が短すぎます。扱うものや成果物の名前も書くと、見つけてもらいやすくなります。')
  if (/<\/?[a-z][^>]*>/i.test(desc)) add('warning', 'what', '説明にタグ(<…>)があると、Claudeでは登録できません。')

  if (!s.steps.some((x) => x.trim())) add('error', 'step-0', '手順を1つ以上書いてください。')
  if (renderSkillMd(s).split('\n').length > 500) add('warning', 'step-0', 'SKILL.mdが500行を超えています。詳しい部分は参考資料に分けてください。')

  const seen = new Set<string>()
  s.files.forEach((f, i) => {
    const key = filePath(f).toLowerCase()
    if (!FILE.test(f.name)) add('error', `file-${i}`, 'ファイル名に使えるのは、半角の英数字と . _ - です。例: style-guide.md')
    else if (seen.has(key)) add('error', `file-${i}`, `${filePath(f)} が2つあります。`)
    else if (!f.when.trim()) add('warning', `file-${i}-when`, `${filePath(f)} をいつ使うかを書くと、読み忘れを防げます。`)
    seen.add(key)
  })
  return out
}

/** zipに入れるファイル一覧。フォルダ名は name と一致させる決まり */
export function skillFiles(s: Skill): Record<string, string> {
  const root = s.name.trim()
  return Object.fromEntries([
    [`${root}/SKILL.md`, renderSkillMd(s)],
    ...s.files.map((f) => [`${root}/${filePath(f)}`, f.content]),
  ])
}

export const canExport = (s: Skill) => !checkSkill(s).some((c) => c.level === 'error')
