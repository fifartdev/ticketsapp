import Stripe from 'stripe'
import type {
  PaymentProvider,
  CreateCheckoutParams,
  CheckoutResult,
  WebhookVerifyResult,
  RefundParams,
  RefundResult,
} from '../types/payment'

const getStripe = () => {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set')
  return new Stripe(key)
}

export const stripeProvider: PaymentProvider = {
  async createCheckout(params: CreateCheckoutParams): Promise<CheckoutResult> {
    const stripe = getStripe()

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: params.customerEmail,
      line_items: [
        {
          quantity: params.quantity,
          price_data: {
            currency: 'eur',
            unit_amount: Math.round(params.unitPrice * 100),
            product_data: {
              name: params.matchTitle,
              description: `${params.venue} | ${params.matchDate}`,
            },
          },
        },
      ],
      metadata: {
        matchId: params.matchId,
        customerName: params.customerName,
        customerEmail: params.customerEmail,
        quantity: String(params.quantity),
      },
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      expires_at: Math.floor(Date.now() / 1000) + 1800, // 30 min
    })

    return { sessionId: session.id, url: session.url! }
  },

  async verifyWebhook(
    payload: string | Buffer,
    signature: string,
  ): Promise<WebhookVerifyResult> {
    const stripe = getStripe()
    const secret = process.env.STRIPE_WEBHOOK_SECRET
    if (!secret) throw new Error('STRIPE_WEBHOOK_SECRET is not set')

    const event = stripe.webhooks.constructEvent(payload, signature, secret)

    if (event.type !== 'checkout.session.completed') {
      throw new Error(`Unhandled event type: ${event.type}`)
    }

    const session = event.data.object as Stripe.Checkout.Session

    return {
      event: event.type,
      paymentReference: session.id,
      customerEmail: session.customer_email || (session.metadata?.customerEmail ?? ''),
      customerName: session.metadata?.customerName ?? '',
      amountTotal: (session.amount_total ?? 0) / 100,
      metadata: (session.metadata as Record<string, string>) ?? {},
    }
  },

  async refund(params: RefundParams): Promise<RefundResult> {
    const stripe = getStripe()

    const sessions = await stripe.checkout.sessions.list({
      limit: 1,
    })

    const paymentIntent = params.paymentReference

    const refund = await stripe.refunds.create({
      payment_intent: paymentIntent,
      ...(params.amount ? { amount: Math.round(params.amount * 100) } : {}),
      reason: (params.reason as Stripe.RefundCreateParams['reason']) ?? 'requested_by_customer',
    })

    return { refundId: refund.id, status: refund.status ?? 'unknown' }
  },
}
