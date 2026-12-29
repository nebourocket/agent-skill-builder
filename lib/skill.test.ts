import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'
import { canExport, checkSkill, emptySkill, LIMITS, renderSkillMd, skillFiles, skillSchema, type Skill } from './skill'
import { STARTERS } from './starters'

const base = STARTERS[0].skill
const errors = (s: Partial<Skill>) => checkSkill({ ...base, ...s }).filter((c) => c.level === 'error').map((c) => c.field)
const front = (md: string) => parse(md.split('---\n')[1])

it.each(STARTERS)('ひな形「$label」は指摘なしで書き出せる', ({ skill }) => {
  expect(checkSkill(skill)).toEqual([])
  expect(skillSchema.parse(skill)).toEqual(skill)
})

describe('名前', () => {
  it.each(['pdf', 'code-review', 'a1-2b', 'a'.repeat(64)])('%s は使える', (name) => expect(errors({ name })).toEqual([]))
  it.each(['', 'PDF', '-pdf', 'pdf-', 'pdf--x', '議事録', 'a b', '../x', 'a'.repeat(65)])('%j は使えない', (name) =>
    expect(errors({ name })).toEqual(['name']))
})

it('説明は合わせて1024文字まで', () => {
  expect(errors({ what: 'あ'.repeat(512), when: 'い'.repeat(511) })).toEqual([])
  expect(errors({ what: 'あ'.repeat(512), when: 'い'.repeat(512) })).toEqual(['what'])
})

it('空のskillは書き出せない', () => {
  expect(canExport(emptySkill())).toBe(false)
  expect(errors(emptySkill())).toEqual(['name', 'what', 'step-0'])
})

describe('SKILL.md', () => {
  it('説明に記号や改行があってもYAMLとして読める', () => {
    const what = 'key: "値" # を扱う\n---\n- \'引用\': {x}'
    const md = renderSkillMd({ ...base, what, when: '' })
    expect(front(md)).toEqual({ name: base.name, description: 'key: "値" # を扱う --- - \'引用\': {x}' })
  })
  it('複数行の手順は番号の下に字下げする', () => {
    expect(renderSkillMd({ ...base, steps: ['一\n二', '', '三'] })).toContain('1. 一\n   二\n2. 三\n')
  })
  it('例の中のコードブロックで囲みが壊れない', () => {
    const md = renderSkillMd({ ...base, examples: [{ input: '```js\nx\n```', output: '' }] })
    expect(md).toContain('````\n```js\nx\n```\n````')
  })
})

describe('ファイル', () => {
  const file = (name: string) => ({ folder: 'references' as const, name, when: 'x', content: 'c' })
  it.each(['../../etc/passwd', 'a/b.md', '.env', '', '資料.md', 'a\\b'])('%j は使えない', (name) =>
    expect(errors({ files: [file(name)] })).toEqual(['file-0']))
  it('大文字小文字だけ違う名前も重複とみなす', () => expect(errors({ files: [file('A.md'), file('a.md')] })).toEqual(['file-1']))
  it('名前と同じフォルダに入る', () => {
    expect(Object.keys(skillFiles({ ...base, files: [file('a.md')] }))).toEqual(['meeting-notes/SKILL.md', 'meeting-notes/references/a.md'])
  })
})

it('大きすぎる内容を受け付けない', () => {
  const half = { folder: 'assets' as const, name: 'a', when: '', content: 'x'.repeat(LIMITS.totalChars / 2 + 1) }
  expect(skillSchema.safeParse({ ...base, files: [half] }).success).toBe(true)
  expect(skillSchema.safeParse({ ...base, files: [half, half] }).success).toBe(false)
})
