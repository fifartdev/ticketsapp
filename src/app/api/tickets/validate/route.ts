import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { hashToken } from '../../../../lib/qrcode'
import { validateTicketSchema } from '../../../../utils/validation'
import { rateLimitScan } from '../../../../utils/rateLimit'
import type { Ticket, Match } from '../../../../payload-types'

export type ScanResult =
  | 'VALID'
  | 'ALREADY_USED'
  | 'INVALID_TOKEN'
  | 'WRONG_MATCH_DATE'
  | 'MATCH_NOT_ACTIVE'

export interface ValidateResponse {
  result: ScanResult
  ticket?: {
    ticketCode: string
    purchaserName: string
    matchTitle: string
    matchDate: string
    kickoffTime: string
    venue: string
  }
}

export async function POST(req: NextRequest) {
  const allowed = await rateLimitScan(req)
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = validateTicketSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json<ValidateResponse>({ result: 'INVALID_TOKEN' })
  }

  const { token } = parsed.data
  const qrHash = hashToken(token)

  const payload = await getPayload({ config })

  const results = await payload.find({
    collection: 'tickets',
    where: { qrHash: { equals: qrHash } },
    depth: 1,
    limit: 1,
  })

  if (results.docs.length === 0) {
    return NextResponse.json<ValidateResponse>({ result: 'INVALID_TOKEN' })
  }

  const ticket = results.docs[0] as Ticket
  const match = ticket.match as Match

  if (!match) {
    return NextResponse.json<ValidateResponse>({ result: 'INVALID_TOKEN' })
  }

  // Validate match status
  if (match.status !== 'published' && match.status !== 'completed') {
    return NextResponse.json<ValidateResponse>({ result: 'MATCH_NOT_ACTIVE' })
  }

  // Validate match date is TODAY
  if (match.matchDate) {
    const matchDay = new Date(match.matchDate).toISOString().slice(0, 10)
    const today = new Date().toISOString().slice(0, 10)
    if (matchDay !== today) {
      return NextResponse.json<ValidateResponse>({ result: 'WRONG_MATCH_DATE' })
    }
  }

  // Check already used
  if (ticket.checkedIn) {
    return NextResponse.json<ValidateResponse>({ result: 'ALREADY_USED' })
  }

  const matchDate = match.matchDate
    ? new Date(match.matchDate).toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'TBC'

  return NextResponse.json<ValidateResponse>({
    result: 'VALID',
    ticket: {
      ticketCode: ticket.ticketCode,
      purchaserName: ticket.purchaserName,
      matchTitle: match.title,
      matchDate,
      kickoffTime: match.kickoffTime,
      venue: match.venue,
    },
  })
}
