import { describe, it, expect } from 'vitest'
import { checkoutSchema, validateTicketSchema, checkinSchema } from '../../src/utils/validation'

describe('checkoutSchema', () => {
  it('accepts valid input', () => {
    const result = checkoutSchema.safeParse({
      matchId: 'abc123',
      customerName: 'John Smith',
      customerEmail: 'john@example.com',
      quantity: 2,
    })
    expect(result.success).toBe(true)
  })

  it('rejects empty name', () => {
    const result = checkoutSchema.safeParse({
      matchId: 'abc123',
      customerName: 'J',
      customerEmail: 'john@example.com',
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid email', () => {
    const result = checkoutSchema.safeParse({
      matchId: 'abc123',
      customerName: 'John Smith',
      customerEmail: 'not-an-email',
    })
    expect(result.success).toBe(false)
  })

  it('rejects quantity above 10', () => {
    const result = checkoutSchema.safeParse({
      matchId: 'abc123',
      customerName: 'John Smith',
      customerEmail: 'john@example.com',
      quantity: 11,
    })
    expect(result.success).toBe(false)
  })

  it('defaults quantity to 1', () => {
    const result = checkoutSchema.safeParse({
      matchId: 'abc123',
      customerName: 'John Smith',
      customerEmail: 'john@example.com',
    })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.quantity).toBe(1)
  })
})

describe('validateTicketSchema', () => {
  it('accepts a valid UUID', () => {
    const result = validateTicketSchema.safeParse({
      token: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result.success).toBe(true)
  })

  it('rejects non-UUID strings', () => {
    const result = validateTicketSchema.safeParse({ token: 'not-a-uuid' })
    expect(result.success).toBe(false)
  })

  it('rejects empty token', () => {
    const result = validateTicketSchema.safeParse({ token: '' })
    expect(result.success).toBe(false)
  })
})
