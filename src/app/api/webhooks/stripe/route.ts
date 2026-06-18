import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getPaymentProvider } from '../../../../services/payment'
import { fulfillOrder } from '../../../../services/tickets'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const signature = req.headers.get('stripe-signature')
  if (!signature) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 })
  }

  const rawBody = await req.text()

  const provider = getPaymentProvider('stripe')

  let webhookData: Awaited<ReturnType<typeof provider.verifyWebhook>>
  try {
    webhookData = await provider.verifyWebhook(rawBody, signature)
  } catch (err) {
    console.error('[stripe-webhook] signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 })
  }

  // Only handle completed checkout
  if (webhookData.event !== 'checkout.session.completed') {
    return NextResponse.json({ received: true })
  }

  const payload = await getPayload({ config })

  try {
    await fulfillOrder({
      payload,
      sessionId: webhookData.paymentReference,
      matchId: webhookData.metadata.matchId,
      customerName: webhookData.customerName,
      customerEmail: webhookData.customerEmail,
      amountTotal: webhookData.amountTotal,
      quantity: parseInt(webhookData.metadata.quantity || '1', 10),
      metadata: webhookData.metadata,
    })
  } catch (err) {
    console.error('[stripe-webhook] fulfillOrder failed:', err)
    // Return 200 so Stripe doesn't retry; log error for manual remediation
    return NextResponse.json({ received: true, warning: 'Fulfillment error — check logs' })
  }

  return NextResponse.json({ received: true })
}
