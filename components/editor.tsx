'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { saveSkill } from '@/app/actions'
import { checkSkill, emptySkill, FOLDERS, LIMITS, skillSchema, type Folder, type Skill, type SkillFile } from '@/lib/skill'
import { STARTERS } from '@/lib/starters'
import { LoginButton, type LoginMethod } from './login'
import { downloadZip, Sheet } from './sheet'

const DRAFT = 'tehon:draft'

interface Props {
  id: string | null
  version: number
  initial: Skill
  loggedIn: boolean
  loginMethod: LoginMethod
  billing: boolean
  children?: ReactNode
}

export function Editor({ id, version: initialVersion, initial, loggedIn, loginMethod, billing, children }: Props) {
  const router = useRouter()
  const [skill, setSkill] = useState(initial)
  const [version, setVersion] = useState(initialVersion)
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(initial))
  const [message, setMessage] = useState<{ text: ReactNode; bad?: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const leaving = useRef(false)

  const checks = useMemo(() => checkSkill(skill), [skill])
  const errors = checks.filter((c) => c.level === 'error')
  const json = JSON.stringify(skill)
  const dirty = json !== savedJson

  // 新規作成の下書きはブラウザに残し、ログインで画面が切り替わっても失わない
  const restored = useRef(id !== null)
  useEffect(() => {
    if (restored.current) return
    restored.current = true
    try {
      const draft = skillSchema.safeParse(JSON.parse(localStorage.getItem(DRAFT) ?? ''))
      if (draft.success) setSkill(draft.data)
    } catch { /* 下書きなし */ }
  }, [])
  useEffect(() => {
    if (id !== null || !dirty || leaving.current) return
    try { localStorage.setItem(DRAFT, json) } catch { /* 保存できない環境では下書きなしで続ける */ }
  }, [id, dirty, json])

  useEffect(() => {
    // 新規はブラウザに下書きが残るので、引き止めるのは保存済みskillの編集中だけ
    if (id === null || !dirty) return
    const warn = (e: BeforeUnloadEvent) => { if (!leaving.current) e.preventDefault() }
    const deleted = () => { leaving.current = true }
    window.addEventListener('beforeunload', warn)
    window.addEventListener('skill-deleted', deleted)
    return () => { window.removeEventListener('beforeunload', warn); window.removeEventListener('skill-deleted', deleted) }
  }, [id, dirty])

  const set = (patch: Partial<Skill>) => { setMessage(null); setSkill((s) => ({ ...s, ...patch })) }
  const replaceAt = <T,>(list: T[], i: number, item: T) => list.map((x, j) => (j === i ? item : x))
  const removeAt = <T,>(list: T[], i: number) => list.filter((_, j) => j !== i)
  const noteFor = (field: string, value: string) =>
    value ? checks.find((c) => c.field === field && c.level === 'error')?.message : undefined

  async function save() {
    setBusy(true)
    setMessage(null)
    try {
      const result = await saveSkill(id, version, skill)
      if (result.ok) {
        setVersion(result.version)
        setSavedJson(json)
        setMessage({ text: '保存しました。' })
        if (id === null) {
          leaving.current = true
          localStorage.removeItem(DRAFT)
          router.replace(`/skills/${result.id}`)
        }
      } else {
        setMessage({ bad: true, text: {
          login: 'ログインの期限が切れています。別のタブでログインしてから、もう一度保存してください。',
          invalid: `保存できる大きさを超えています。全体で${LIMITS.totalChars.toLocaleString()}文字までに減らしてください。`,
          conflict: '別の画面で先に保存されています。必要な部分をコピーしてから、読み込み直してください。',
          missing: 'このskillは見つかりません。削除された可能性があります。',
          limit: billing
            ? <>保存できる数の上限です。不要なskillを消すか、<Link href="/pricing">Proに加入</Link>してください。</>
            : '保存できる数の上限です。不要なskillを消してください。',
        }[result.reason] })
      }
    } catch {
      setMessage({ bad: true, text: '保存できませんでした。通信を確認して、もう一度押してください。' })
    } finally {
      setBusy(false)
    }
  }

  async function addFiles(folder: Folder, picked: FileList | null) {
    const added: SkillFile[] = []
    for (const file of picked ?? []) {
      const content = file.size <= LIMITS.totalChars * 4 ? await file.text() : '\0'
      if (content.includes('\0') || content.includes('\uFFFD')) {
        setMessage({ bad: true, text: `${file.name} は追加できません。大きすぎない文字だけのファイル(UTF-8)を選んでください。` })
        return
      }
      added.push({ folder, name: file.name, when: '', content })
    }
    if (skill.files.length + added.length > LIMITS.files) {
      setMessage({ bad: true, text: `追加できるファイルは${LIMITS.files}個までです。` })
      return
    }
    set({ files: [...skill.files, ...added] })
  }

  function jump(field: string) {
    const el = document.getElementById(field)
    el?.scrollIntoView({ block: 'center' })
    el?.focus({ preventScroll: true })
  }

  const pristine = json === JSON.stringify(emptySkill())
  return (
    <div className="editor">
      <form className="form" onSubmit={(e) => { e.preventDefault(); if (loggedIn) void save() }}>
        <h1>{id ? skill.title || skill.name || '名前のないskill' : '新しいskill'}</h1>
        {id === null && pristine && (
          <div className="starters">
            <p>ひな形から始めると、書き方の見本になります。</p>
            <div className="row">
              {STARTERS.map((s) => <button key={s.id} type="button" className="button" onClick={() => set(s.skill)}>{s.label}</button>)}
            </div>
          </div>
        )}

        <section className="group">
          <h2>どんなskillか</h2>
          <Field id="title" label="見出し" value={skill.title} onChange={(title) => set({ title })} placeholder="議事録の作成" />
          <Field id="name" label="名前" value={skill.name} onChange={(name) => set({ name })} placeholder="meeting-notes" hint="フォルダ名になります。小文字の英字・数字・ハイフンだけが使えます" error={noteFor('name', skill.name)} mono />
          <Field id="what" label="何をするか" rows={3} value={skill.what} onChange={(what) => set({ what })} placeholder="会議の文字起こしから、決定事項と宿題が分かる議事録を作る。" error={noteFor('what', skill.what)} />
          <Field id="when" label="いつ使うか" rows={3} value={skill.when} onChange={(when) => set({ when })} placeholder="会議の記録を渡されたときや、議事録を頼まれたときに使う。" hint="エージェントはこの2つの欄を読んで、使うかどうかを決めます" />
        </section>

        <section className="group">
          <h2>手順</h2>
          <ol className="steps">
            {skill.steps.map((step, i) => (
              <li key={i}>
                <textarea id={`step-${i}`} aria-label={`手順${i + 1}`} rows={2} value={step} onChange={(e) => set({ steps: replaceAt(skill.steps, i, e.target.value) })} />
                <div className="row end">
                  {i > 0 && <button type="button" className="text" aria-label={`手順${i + 1}を上へ`} onClick={() => {
                    const steps = [...skill.steps]; [steps[i - 1], steps[i]] = [steps[i], steps[i - 1]]; set({ steps })
                  }}>上へ</button>}
                  {skill.steps.length > 1 && <button type="button" className="text" aria-label={`手順${i + 1}を削除`} onClick={() => set({ steps: removeAt(skill.steps, i) })}>削除</button>}
                </div>
              </li>
            ))}
          </ol>
          <button type="button" className="button" onClick={() => set({ steps: [...skill.steps, ''] })}>手順を追加</button>
        </section>

        <section className="group">
          <h2>例</h2>
          <p>良い結果の見本があると、仕上がりがそろいます。</p>
          {skill.examples.map((ex, i) => (
            <div key={i} className="item">
              <Field id={`ex-${i}-in`} label={`例${i + 1}の入力`} rows={3} value={ex.input} onChange={(input) => set({ examples: replaceAt(skill.examples, i, { ...ex, input }) })} />
              <Field id={`ex-${i}-out`} label={`例${i + 1}の出力`} rows={3} value={ex.output} onChange={(output) => set({ examples: replaceAt(skill.examples, i, { ...ex, output }) })} />
              <div className="row end"><button type="button" className="text" aria-label={`例${i + 1}を削除`} onClick={() => set({ examples: removeAt(skill.examples, i) })}>削除</button></div>
            </div>
          ))}
          <button type="button" className="button" onClick={() => set({ examples: [...skill.examples, { input: '', output: '' }] })}>例を追加</button>
        </section>

        <section className="group">
          <h2>注意点</h2>
          <Field id="notes" label="してはいけないこと、迷いやすい場合の決め方" rows={4} value={skill.notes} onChange={(notes) => set({ notes })} />
        </section>

        <section className="group">
          <h2>追加ファイル</h2>
          {skill.files.map((f, i) => {
            const patch = (p: Partial<SkillFile>) => set({ files: replaceAt(skill.files, i, { ...f, ...p }) })
            return (
              <div key={i} className="item">
                <p className="file-kind">{FOLDERS[f.folder].label}</p>
                <Field id={`file-${i}`} label="ファイル名" value={f.name} onChange={(name) => patch({ name })} placeholder={f.folder === 'scripts' ? 'convert.py' : 'guide.md'} error={noteFor(`file-${i}`, f.name)} mono />
                <Field id={`file-${i}-when`} label="いつ使うか" value={f.when} onChange={(when) => patch({ when })} />
                <Field id={`file-${i}-content`} label="中身" rows={6} value={f.content} onChange={(content) => patch({ content })} mono />
                <div className="row end"><button type="button" className="text" aria-label={`${f.name || 'ファイル'}を削除`} onClick={() => set({ files: removeAt(skill.files, i) })}>削除</button></div>
              </div>
            )
          })}
          <ul className="file-add">
            {(Object.keys(FOLDERS) as Folder[]).map((folder) => (
              <li key={folder}>
                <div><strong>{FOLDERS[folder].label}</strong><p>{FOLDERS[folder].hint}</p></div>
                <div className="row">
                  <button type="button" className="button" aria-label={`${FOLDERS[folder].label}を書く`} disabled={skill.files.length >= LIMITS.files} onClick={() => set({ files: [...skill.files, { folder, name: '', when: '', content: '' }] })}>書く</button>
                  <label className="button">
                    選ぶ<input type="file" multiple aria-label={`${FOLDERS[folder].label}のファイルを選ぶ`} onChange={(e) => { const input = e.target; void addFiles(folder, input.files).finally(() => { input.value = '' }) }} />
                  </label>
                </div>
              </li>
            ))}
          </ul>
        </section>
        {children}
      </form>

      <aside className="side" aria-label="できあがり">
        <div className="actions">
          {loggedIn
            ? <button type="button" className="primary" disabled={busy || (!dirty && id !== null)} onClick={save}>{busy ? '保存中' : '保存'}</button>
            : <LoginButton method={loginMethod} next="/new" label="GitHubでログインして保存" className="primary" />}
          <button type="button" className="button" disabled={errors.length > 0} onClick={() => downloadZip(skill)}>zipをダウンロード</button>
          <p role="status" className={message?.bad ? 'red' : ''}>{message?.text ?? (id && dirty ? '保存していない変更があります。' : '')}</p>
        </div>
        <Sheet skill={skill} passed={checks.length === 0} />
        {checks.length > 0 && (
          <div className="checks">
            <h2>{errors.length ? `直すところ ${errors.length}か所` : 'ダウンロードできます'}</h2>
            <ul>
              {checks.map((c, i) => (
                <li key={i} className={c.level}><button type="button" onClick={() => jump(c.field)}>{c.message}</button></li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  )
}

interface FieldProps { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string; error?: string; rows?: number; mono?: boolean }

function Field({ id, label, value, onChange, placeholder, hint, error, rows, mono }: FieldProps) {
  const noteId = useId()
  const note = error || hint
  const shared = { id, value, placeholder, className: mono ? 'mono' : undefined, 'aria-describedby': note ? noteId : undefined, 'aria-invalid': error ? true : undefined }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {rows
        ? <textarea {...shared} rows={rows} onChange={(e) => onChange(e.target.value)} />
        : <input {...shared} type="text" autoCapitalize={mono ? 'none' : undefined} spellCheck={mono ? false : undefined} onChange={(e) => onChange(e.target.value)} />}
      {note && <p id={noteId} className={error ? 'note red' : 'note'}>{note}</p>}
    </div>
  )
}
