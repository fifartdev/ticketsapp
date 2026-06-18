import { describe, it, expect } from 'vitest'
import {
  generateTicketCode,
  generateQrToken,
  hashToken,
  generateQrDataUrl,
} from '../../src/lib/qrcode'

describe('generateTicketCode', () => {
  it('follows TKT-YYYY-XXXXXXXX format', () => {
    const code = generateTicketCode()
    expect(code).toMatch(/^TKT-\d{4}-[A-F0-9]{8}$/)
  })

  it('generates unique codes', () => {
    const codes = Array.from({ length: 100 }, () => generateTicketCode())
    const unique = new Set(codes)
    expect(unique.size).toBe(100)
  })
})

describe('generateQrToken', () => {
  it('produces a valid UUID v4', () => {
    const token = generateQrToken()
    expect(token).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
  })

  it('generates unique tokens', () => {
    const tokens = Array.from({ length: 1000 }, () => generateQrToken())
    expect(new Set(tokens).size).toBe(1000)
  })
})

describe('hashToken', () => {
  it('returns a 64-char hex SHA-256 hash', () => {
    const hash = hashToken('test-token')
    expect(hash).toHaveLength(64)
    expect(hash).toMatch(/^[a-f0-9]+$/)
  })

  it('is deterministic', () => {
    const token = 'stable-input'
    expect(hashToken(token)).toBe(hashToken(token))
  })

  it('different tokens produce different hashes', () => {
    expect(hashToken('a')).not.toBe(hashToken('b'))
  })

  it('never exposes the original token in the hash', () => {
    const token = 'super-secret-uuid'
    expect(hashToken(token)).not.toContain(token)
  })
})

describe('generateQrDataUrl', () => {
  it('returns a data URL starting with data:image/png', async () => {
    const token = generateQrToken()
    const url = await generateQrDataUrl(token)
    expect(url).toMatch(/^data:image\/png;base64,/)
  })
})
