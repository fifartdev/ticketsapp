import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { hashToken } from '../../../../lib/qrcode'
import { checkinSchema } from '../../../../utils/validation'
import { rateLimitScan } from '../../../../utils/rateLimit'
import type { Ticket, Match, User } from '../../../../payload-types'

export async function POST(req: NextRequest) {
  const allowed = await rateLimitScan(req)
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  const payload = await getPayload({ config })

  // Authenticate via Payload cookie/token
  const { user } = await payload.auth({ headers: req.headers })
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const typedUser = user as User
  const allowedRoles = ['super-admin', 'admin', 'gatekeeper']
  if (!typedUser.role || !allowedRoles.includes(typedUser.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = checkinSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 400 })
  }

  const { token, deviceInfo } = parsed.data
  const qrHash = hashToken(token)

  const results = await payload.find({
    collection: 'tickets',
    where: { qrHash: { equals: qrHash } },
    depth: 1,
    limit: 1,
  })

  if (results.docs.length === 0) {
    return NextResponse.json({ result: 'INVALID_TOKEN' })
  }

  const ticket = results.docs[0] as Ticket
  const match = ticket.match as Match

  if (!match) return NextResponse.json({ result: 'INVALID_TOKEN' })

  if (match.status !== 'published' && match.status !== 'completed') {
    return NextResponse.json({ result: 'MATCH_NOT_ACTIVE' })
  }

  if (match.matchDate) {
    const matchDay = new Date(match.matchDate).toISOString().slice(0, 10)
    const today = new Date().toISOString().slice(0, 10)
    if (matchDay !== today) {
      return NextResponse.json({ result: 'WRONG_MATCH_DATE' })
    }
  }

  if (ticket.checkedIn) {
    return NextResponse.json({ result: 'ALREADY_USED' })
  }

  const now = new Date().toISOString()

  // Update ticket — atomically
  await payload.update({
    collection: 'tickets',
    id: ticket.id,
    data: {
      checkedIn: true,
      checkedInAt: now,
      checkedInBy: typedUser.id,
    },
    context: { skipHooks: true },
  })

  // Create check-in audit record
  await payload.create({
    collection: 'check-ins',
    data: {
      ticket: ticket.id,
      match: typeof ticket.match === 'object' ? ticket.match.id : ticket.match,
      scannedAt: now,
      scannerUser: typedUser.id,
      scannerDevice: deviceInfo ?? req.headers.get('user-agent') ?? 'unknown',
    },
  })

  return NextResponse.json({
    result: 'VALID',
    ticket: {
      ticketCode: ticket.ticketCode,
      purchaserName: ticket.purchaserName,
    },
  })
}
