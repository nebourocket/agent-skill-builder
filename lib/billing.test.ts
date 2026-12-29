import { Pool } from 'pg'
import type Stripe from 'stripe'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createBilling } from './billing'
import { FREE_SKILLS, planFor } from './plan'

const url = process.env.TEST_DATABASE_URL

it('プランごとの範囲', () => {
  expect(planFor(false, null)).toMatchObject({ pro: false, history: true })
  expect(planFor(true, null)).toEqual({ pro: false, history: false, maxSkills: FREE_SKILLS })
  expect(planFor(true, 'active')).toMatchObject({ pro: true, history: true })
  expect(planFor(true, 'past_due').pro).toBe(true)
  for (const s of ['canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused']) expect(planFor(true, s).pro).toBe(false)
})

describe.skipIf(!url)('billing', () => {
  const pool = new Pool({ connectionString: url })
  const user = { id: 'a', email: 'a@example.com' }
  let subs: unknown[] = []
  const sub = (status: string, price = 'price_pro', extra = {}) =>
    ({ status, cancel_at: null, cancel_at_period_end: false, items: { data: [{ price: { id: price }, current_period_end: 1_900_000_000 }] }, ...extra })
  const fake = {
    customers: { create: vi.fn(async () => ({ id: 'cus_1' })) },
    subscriptions: { list: vi.fn(async () => ({ data: subs })) },
    billingPortal: { sessions: { create: vi.fn(async () => ({ url: 'https://portal' })) } },
    checkout: { sessions: {
      list: vi.fn(async () => ({ data: [{ id: 'cs_old' }] })),
      expire: vi.fn(async () => ({})),
      create: vi.fn(async () => ({ url: 'https://checkout' })),
    } },
  }
  const billing = createBilling(fake as unknown as Stripe, pool, 'price_pro')
  const event = (type: string, object: object) => ({ type, data: { object } }) as unknown as Stripe.Event

  beforeEach(async () => {
    vi.clearAllMocks()
    subs = []
    await pool.query('truncate "user" cascade')
    await pool.query(`insert into "user" (id, name, email, "emailVerified") values ('a','A','a@example.com',true)`)
  })
  afterAll(() => pool.end())

  it('申し込みから解約まで', async () => {
    expect(await billing.checkoutUrl(user, 'https://x')).toBe('https://checkout')
    expect(fake.checkout.sessions.expire).toHaveBeenCalledWith('cs_old')
    expect((await billing.status('a'))?.status).toBeNull()

    subs = [sub('active')]
    await billing.handle(event('checkout.session.completed', { customer: 'cus_1' }))
    expect((await billing.status('a'))?.status).toBe('active')

    subs = [sub('active', 'price_pro', { cancel_at_period_end: true })]
    await billing.handle(event('customer.subscription.updated', { customer: 'cus_1' }))
    expect((await billing.status('a'))?.cancelAt?.getTime()).toBe(1_900_000_000_000)

    subs = [sub('canceled')]
    // 古い通知が後から届いても、いまの状態になる
    await billing.handle(event('checkout.session.completed', { customer: 'cus_1' }))
    expect(await billing.status('a')).toEqual({ status: 'canceled', cancelAt: null })
  })

  it('加入中にもう一度申し込んでも、二重に請求しない', async () => {
    await billing.checkoutUrl(user, 'https://x')
    subs = [sub('canceled'), sub('active')]
    fake.checkout.sessions.create.mockClear()
    expect(await billing.checkoutUrl(user, 'https://x')).toBe('https://portal')
    expect(fake.checkout.sessions.create).not.toHaveBeenCalled()
    expect(fake.customers.create).toHaveBeenCalledTimes(1)
  })

  it('別の商品の契約では有料プランにならない', async () => {
    await billing.checkoutUrl(user, 'https://x')
    subs = [sub('active', 'price_other')]
    await billing.sync('cus_1')
    expect((await billing.status('a'))?.status).toBeNull()
  })

  it('知らない顧客の通知は無視する', async () => {
    await billing.handle(event('invoice.paid', { customer: 'cus_unknown' }))
    expect(fake.subscriptions.list).not.toHaveBeenCalled()
  })
})
