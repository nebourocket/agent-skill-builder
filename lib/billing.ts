import type { Pool } from 'pg'
import type Stripe from 'stripe'
import { isActive } from './plan'

const EVENTS = new Set([
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed',
])

const idOf = (v: unknown) => (typeof v === 'string' ? v : v && typeof v === 'object' && 'id' in v ? String(v.id) : null)

export function createBilling(stripe: Stripe, pool: Pool, priceId: string) {
  /** 状態は通知の中身ではなくStripeに聞き直す。通知の重複や順番の入れ替わりがあっても正しくなる */
  async function sync(customerId: string) {
    const client = await pool.connect()
    try {
      await client.query('begin')
      const { rowCount } = await client.query('select 1 from billing where customer_id = $1 for update', [customerId])
      if (rowCount) {
        const { data } = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 20 })
        const own = data.filter((s) => s.items.data.some((i) => i.price.id === priceId))
        const sub = own.find((s) => isActive(s.status)) ?? own[0]
        const end = sub?.cancel_at ?? (sub?.cancel_at_period_end ? sub.items.data[0].current_period_end : null)
        await client.query(
          'update billing set status = $2, cancel_at = to_timestamp($3), updated_at = now() where customer_id = $1',
          [customerId, sub?.status ?? null, end])
      }
      await client.query('commit')
    } catch (error) {
      await client.query('rollback')
      throw error
    } finally {
      client.release()
    }
  }

  async function customerFor(user: { id: string; email: string }) {
    const { rows } = await pool.query('select customer_id from billing where user_id = $1', [user.id])
    if (rows[0]) return rows[0].customer_id as string
    const customer = await stripe.customers.create({ email: user.email }, { idempotencyKey: `customer-${user.id}` })
    await pool.query('insert into billing (user_id, customer_id) values ($1, $2) on conflict do nothing', [user.id, customer.id])
    return customer.id
  }

  const portal = async (customer: string, baseUrl: string) =>
    (await stripe.billingPortal.sessions.create({ customer, return_url: `${baseUrl}/pricing` })).url

  return {
    sync,

    async status(userId: string) {
      const { rows } = await pool.query('select status, cancel_at as "cancelAt" from billing where user_id = $1', [userId])
      return (rows[0] ?? null) as { status: string | null; cancelAt: Date | null } | null
    },

    /** 申し込み画面のURL。すでに加入していれば、二重に申し込まないよう管理画面を返す */
    async checkoutUrl(user: { id: string; email: string }, baseUrl: string) {
      const customer = await customerFor(user)
      await sync(customer)
      if (isActive((await this.status(user.id))?.status)) return portal(customer, baseUrl)
      const open = await stripe.checkout.sessions.list({ customer, status: 'open' })
      await Promise.all(open.data.map((s) => stripe.checkout.sessions.expire(s.id)))
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer,
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${baseUrl}/pricing?done=1`,
        cancel_url: `${baseUrl}/pricing`,
        integration_identifier: 'tehon_pro_kqvzmwtr',
      })
      if (!session.url) throw new Error('Checkout Session に url がありません')
      return session.url
    },

    async portalUrl(userId: string, baseUrl: string) {
      const { rows } = await pool.query('select customer_id from billing where user_id = $1', [userId])
      return rows[0] ? portal(rows[0].customer_id, baseUrl) : null
    },

    async handle(event: Stripe.Event) {
      if (!EVENTS.has(event.type)) return
      const customer = idOf((event.data.object as { customer?: unknown }).customer)
      if (customer) await sync(customer)
    },
  }
}
