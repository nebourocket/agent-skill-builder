'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { billing, planOf, session } from '@/lib/server'
import { skillSchema } from '@/lib/skill'
import type { SaveResult } from '@/lib/store'

export type ActionSaveResult = SaveResult | { ok: false; reason: 'login' | 'invalid' }

export async function saveSkill(id: string | null, baseVersion: number, input: unknown): Promise<ActionSaveResult> {
  const s = await session()
  if (!s) return { ok: false, reason: 'login' }
  const content = skillSchema.safeParse(input)
  if (!content.success || !Number.isSafeInteger(baseVersion)) return { ok: false, reason: 'invalid' }
  const result = id === null
    ? await s.store.create(s.user.id, content.data, (await planOf(s.user.id)).maxSkills)
    : await s.store.update(s.user.id, String(id), baseVersion, content.data)
  if (result.ok) revalidatePath('/')
  return result
}

export async function deleteSkill(id: string) {
  const s = await session()
  if (!s) return
  await s.store.remove(s.user.id, String(id))
  redirect('/')
}

export async function setShared(id: string, shared: boolean): Promise<string | null> {
  const s = await session()
  if (!s) return null
  const shareId = await s.store.setShared(s.user.id, String(id), shared === true)
  revalidatePath('/')
  return shareId
}

export async function restoreVersion(id: string, version: number) {
  const s = await session()
  if (!s || !(await planOf(s.user.id)).history) return
  const [current, old] = await Promise.all([s.store.get(s.user.id, id), s.store.versionContent(s.user.id, id, version)])
  if (current && old) await s.store.update(s.user.id, id, current.version, old)
  redirect(`/skills/${encodeURIComponent(id)}`)
}

const baseUrl = () => process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'

export async function startCheckout() {
  const s = await session()
  if (!s || !billing) return
  redirect(await billing.checkoutUrl(s.user, baseUrl()))
}

export async function openPortal() {
  const s = await session()
  if (!s || !billing) return
  redirect((await billing.portalUrl(s.user.id, baseUrl())) ?? '/pricing')
}
