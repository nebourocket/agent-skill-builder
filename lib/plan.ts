import { MAX_SKILLS } from './store'

export const FREE_SKILLS = 3

export interface Plan { pro: boolean; maxSkills: number; history: boolean }

/** 支払いの再試行中(past_due)は使えるままにする。Stripeが諦めると canceled か unpaid になる */
const ACTIVE = new Set(['active', 'trialing', 'past_due'])
export const isActive = (status: string | null | undefined) => ACTIVE.has(status ?? '')

/** 課金を設定していない間は、全員が全機能を使える */
export function planFor(billingEnabled: boolean, status: string | null | undefined): Plan {
  const pro = billingEnabled && isActive(status)
  const all = !billingEnabled || pro
  return { pro, maxSkills: all ? MAX_SKILLS : FREE_SKILLS, history: all }
}
