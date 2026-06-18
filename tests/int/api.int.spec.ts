import { describe, it, expect, vi } from 'vitest'

// Integration tests that hit the database are skipped in CI unless DATABASE_URI is set.
// Run against a real Neon database by setting DATABASE_URI in .env.test
const skipDb = !process.env.DATABASE_URI

describe.skipIf(skipDb)('Payload API integration', () => {
  it.todo('fetches users from the database')
  it.todo('creates and reads a match')
  it.todo('idempotency: duplicate webhook does not create two orders')
})

describe('API module shape', () => {
  it('checkout schema is importable', async () => {
    const { checkoutSchema } = await import('../../src/utils/validation')
    expect(checkoutSchema).toBeDefined()
  })

  it('payment provider registry resolves stripe', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_dummy'
    const { getPaymentProvider } = await import('../../src/services/payment')
    const provider = getPaymentProvider('stripe')
    expect(provider).toBeDefined()
    expect(typeof provider.createCheckout).toBe('function')
    expect(typeof provider.verifyWebhook).toBe('function')
    expect(typeof provider.refund).toBe('function')
  })

  it('throws for unknown payment provider', async () => {
    const { getPaymentProvider } = await import('../../src/services/payment')
    expect(() => getPaymentProvider('unknown')).toThrow(
      'Payment provider "unknown" not registered',
    )
  })
})
