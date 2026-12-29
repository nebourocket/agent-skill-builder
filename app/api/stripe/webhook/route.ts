import type Stripe from 'stripe'
import { billing, stripe } from '@/lib/server'

export async function POST(request: Request) {
  if (!stripe || !billing) return new Response('Not found', { status: 404 })
  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(
      await request.text(), request.headers.get('stripe-signature') ?? '', process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return new Response('Invalid signature', { status: 400 })
  }
  // ここで失敗すると500になり、Stripeが後で送り直す
  await billing.handle(event)
  return new Response('ok')
}
