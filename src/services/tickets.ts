import type { Payload } from 'payload'
import {
  generateTicketCode,
  generateQrToken,
  hashToken,
  generateQrDataUrl,
} from '../lib/qrcode'
import { sendTicketEmail } from './email'
import type { Match, Order } from '../payload-types'

interface FulfillOrderParams {
  payload: Payload
  sessionId: string
  matchId: string // Stripe metadata always sends strings
  customerName: string
  customerEmail: string
  amountTotal: number
  quantity: number
  metadata: Record<string, string>
}

export async function fulfillOrder(params: FulfillOrderParams): Promise<void> {
  const {
    payload,
    sessionId,
    matchId,
    customerName,
    customerEmail,
    amountTotal,
    quantity,
    metadata,
  } = params

  // Payload PostgreSQL uses numeric IDs; coerce the string from Stripe metadata
  const matchIdNum = Number(matchId)
  if (isNaN(matchIdNum)) throw new Error(`Invalid matchId: ${matchId}`)

  // Idempotency: skip if order already exists for this payment reference
  const existingOrders = await payload.find({
    collection: 'orders',
    where: { paymentReference: { equals: sessionId } },
    limit: 1,
  })

  if (existingOrders.docs.length > 0) {
    console.log(`[tickets] Order for session ${sessionId} already processed — skipping`)
    return
  }

  // Fetch match
  const match = (await payload.findByID({
    collection: 'matches',
    id: matchIdNum,
    depth: 0,
  })) as Match

  if (!match) throw new Error(`Match ${matchId} not found`)

  // Create order
  const order = (await payload.create({
    collection: 'orders',
    data: {
      customerName,
      customerEmail,
      match: matchIdNum,
      paymentStatus: 'paid',
      paymentProvider: 'stripe',
      paymentReference: sessionId,
      totalAmount: amountTotal,
      quantity,
      metadata,
    },
  })) as Order

  // Create tickets (one per quantity)
  for (let i = 0; i < quantity; i++) {
    const ticketCode = generateTicketCode()
    const qrToken = generateQrToken()
    const qrHash = hashToken(qrToken)

    const ticket = await payload.create({
      collection: 'tickets',
      data: {
        ticketCode,
        qrToken,
        qrHash,
        purchaserName: customerName,
        purchaserEmail: customerEmail,
        match: matchIdNum,
        order: order.id,
        issuedAt: new Date().toISOString(),
        checkedIn: false,
      },
    })

    const qrDataUrl = await generateQrDataUrl(qrToken)

    const matchDate = match.matchDate
      ? new Date(match.matchDate).toLocaleDateString('en-GB', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      : 'TBC'

    await sendTicketEmail({
      purchaserName: customerName,
      purchaserEmail: customerEmail,
      matchTitle: match.title,
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      venue: match.venue,
      matchDate,
      kickoffTime: match.kickoffTime,
      ticketCode: ticket.ticketCode,
      qrDataUrl,
      appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    })
  }

  // Update tickets sold count
  await payload.update({
    collection: 'matches',
    id: matchIdNum,
    data: { ticketsSold: (match.ticketsSold ?? 0) + quantity },
    context: { skipHooks: true },
  })

  // Mark sold out if at capacity
  if ((match.ticketsSold ?? 0) + quantity >= match.capacity) {
    await payload.update({
      collection: 'matches',
      id: matchIdNum,
      data: { status: 'sold-out' },
      context: { skipHooks: true },
    })
  }
}
