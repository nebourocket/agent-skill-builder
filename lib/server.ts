import 'server-only'
import Stripe from 'stripe'
import { currentUser } from './auth'
import { createBilling } from './billing'
import { pool } from './db'
import { planFor } from './plan'
import { createStore } from './store'

export const store = pool && createStore(pool)

const { STRIPE_SECRET_KEY, STRIPE_PRICE_ID, STRIPE_WEBHOOK_SECRET } = process.env

export const seller = {
  name: process.env.SELLER_NAME, address: process.env.SELLER_ADDRESS,
  phone: process.env.SELLER_PHONE, email: process.env.SELLER_EMAIL,
}
const live = STRIPE_SECRET_KEY?.includes('_live_')
const sellerReady = Object.values(seller).every(Boolean)

export const stripe = STRIPE_SECRET_KEY && STRIPE_PRICE_ID && STRIPE_WEBHOOK_SECRET && (!live || sellerReady)
  ? new Stripe(STRIPE_SECRET_KEY)
  : null
export const billing = stripe && pool && createBilling(stripe, pool, STRIPE_PRICE_ID!)

export async function planOf(userId: string) {
  return planFor(Boolean(billing), (await billing?.status(userId))?.status)
}

let cached: { text: string; until: number } | null = null
/** 表示する価格もStripeから取り、画面と請求額を食い違わせない */
export async function priceText(): Promise<string | null> {
  if (!stripe) return null
  if (cached && cached.until > Date.now()) return cached.text
  const price = await stripe.prices.retrieve(STRIPE_PRICE_ID!)
  const format = new Intl.NumberFormat('ja-JP', { style: 'currency', currency: price.currency })
  const digits = format.resolvedOptions().maximumFractionDigits ?? 0
  const amount = format.format((price.unit_amount ?? 0) / 10 ** digits)
  const text = `${price.recurring?.interval === 'year' ? '年' : '月'}${amount}(税込)`
  cached = { text, until: Date.now() + 600_000 }
  return text
}

/** ログインしていなければ null。ページとServer Actionの入口で必ず使う */
export async function session() {
  const user = store && (await currentUser())
  return user && store ? { user, store } : null
}
