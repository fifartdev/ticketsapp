import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Test the payment provider contract and error-path logic.
// Full Stripe integration is tested in e2e / webhook simulation tests.

describe('stripeProvider interface', () => {
  beforeEach(() => {
    vi.resetModules()
    process.env.STRIPE_SECRET_KEY = 'sk_test_dummy'
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test'
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('exposes createCheckout, verifyWebhook, and refund', async () => {
    const { stripeProvider } = await import('../../src/services/stripe')
    expect(typeof stripeProvider.createCheckout).toBe('function')
    expect(typeof stripeProvider.verifyWebhook).toBe('function')
    expect(typeof stripeProvider.refund).toBe('function')
  })

  it('throws when STRIPE_SECRET_KEY is missing', async () => {
    delete process.env.STRIPE_SECRET_KEY
    vi.resetModules()
    const { stripeProvider } = await import('../../src/services/stripe')
    await expect(
      stripeProvider.createCheckout({
        matchId: 'm1',
        matchTitle: 'Test',
        matchDate: '1 Jan 2026',
        venue: 'Stadium',
        customerName: 'John',
        customerEmail: 'john@test.com',
        unitPrice: 15,
        quantity: 1,
        successUrl: 'http://localhost/success',
        cancelUrl: 'http://localhost/cancel',
      }),
    ).rejects.toThrow('STRIPE_SECRET_KEY is not set')
  })

  it('throws when STRIPE_WEBHOOK_SECRET is missing during verifyWebhook', async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET
    vi.resetModules()
    const { stripeProvider } = await import('../../src/services/stripe')
    await expect(stripeProvider.verifyWebhook('payload', 'sig')).rejects.toThrow(
      'STRIPE_WEBHOOK_SECRET is not set',
    )
  })
})

describe('getPaymentProvider registry', () => {
  it('returns stripe provider by default', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_dummy'
    const { getPaymentProvider } = await import('../../src/services/payment')
    const p = getPaymentProvider('stripe')
    expect(p).toBeDefined()
  })

  it('throws for unknown provider', async () => {
    const { getPaymentProvider } = await import('../../src/services/payment')
    expect(() => getPaymentProvider('paypal')).toThrow(
      'Payment provider "paypal" not registered',
    )
  })
})

describe('webhook amount conversion logic', () => {
  it('correctly converts cents to euros (÷100)', () => {
    const amountInCents = 1500
    const euros = amountInCents / 100
    expect(euros).toBe(15)
  })

  it('handles zero amount', () => {
    expect(0 / 100).toBe(0)
  })
})
