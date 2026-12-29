'use client'
import { useRouter } from 'next/navigation'
import type { Skill } from '@/lib/skill'
import { downloadZip } from './sheet'

export function SharedActions({ skill, canExport }: { skill: Skill; canExport: boolean }) {
  const router = useRouter()
  return (
    <div className="row">
      {canExport && <button type="button" className="primary" onClick={() => downloadZip(skill)}>zipをダウンロード</button>}
      <button type="button" className="button" onClick={() => {
        if (localStorage.getItem('tehon:draft') && !confirm('作りかけの下書きを、このskillに置き換えますか?')) return
        localStorage.setItem('tehon:draft', JSON.stringify(skill))
        router.push('/new')
      }}>コピーして編集</button>
    </div>
  )
}
