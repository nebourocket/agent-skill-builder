'use client'
import { zipSync, strToU8 } from 'fflate'
import { useState } from 'react'
import { filePath, renderSkillMd, skillFiles, type Skill } from '@/lib/skill'

export function downloadZip(skill: Skill) {
  const files = Object.fromEntries(Object.entries(skillFiles(skill)).map(([path, text]) => [path, strToU8(text)]))
  const url = URL.createObjectURL(new Blob([zipSync(files) as Uint8Array<ArrayBuffer>], { type: 'application/zip' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${skill.name.trim()}.zip`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** 全部の確認に通ったときだけ付く花丸 */
function Hanamaru() {
  return (
    <svg className="hanamaru" viewBox="0 0 120 120" role="img" aria-label="花丸">
      <path pathLength="1" d="M60 60c4-6 13-2 12 6-1 10-15 13-22 5-9-10-3-27 11-30 18-4 33 11 30 28-3 19-24 29-41 21C30 81 26 57 37 42c12-16 36-18 50-5" />
      <path pathLength="1" d="M87 37c8-14 24-1 14 11 16 1 15 20 0 21 10 11-3 24-15 16 0 16-20 18-24 4-8 13-26 5-21-10-15 5-24-12-11-20-14-7-5-25 10-20-4-15 15-22 23-9 5-14 24-9 24 7" />
    </svg>
  )
}

export function Sheet({ skill, passed = false }: { skill: Skill; passed?: boolean }) {
  const [open, setOpen] = useState(0)
  const files = [{ path: 'SKILL.md', text: renderSkillMd(skill) }, ...skill.files.filter((f) => f.name).map((f) => ({ path: filePath(f), text: f.content }))]
  const current = files[open] ?? files[0]
  return (
    <div className="sheet">
      <div className="sheet-tabs" role="group" aria-label="表示するファイル">
        {files.map((f, i) => (
          <button key={i} type="button" aria-pressed={current === f} onClick={() => setOpen(i)}>{f.path}</button>
        ))}
      </div>
      <pre tabIndex={0} aria-label={`${current.path} の中身`}>{current.text}</pre>
      {passed && <Hanamaru />}
    </div>
  )
}
