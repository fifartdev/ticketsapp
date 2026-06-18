import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { checkoutSchema } from '../../../utils/validation'
import { getPaymentProvider } from '../../../services/payment'
import { rateLimitCheckout } from '../../../utils/rateLimit'
import type { Match } from '../../../payload-types'

export async function POST(req: NextRequest) {
  const allowed = await rateLimitCheckout(req)
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = checkoutSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.error.issues }, { status: 400 })
  }

  const { matchId, customerName, customerEmail, quantity } = parsed.data

  const payload = await getPayload({ config })

  // Fetch and validate match
  let match: Match
  try {
    match = (await payload.findByID({
      collection: 'matches',
      id: matchId,
      depth: 0,
    })) as Match
  } catch {
    return NextResponse.json({ error: 'Match not found' }, { status: 404 })
  }

  if (match.status !== 'published') {
    return NextResponse.json({ error: 'Tickets are not available for this match' }, { status: 400 })
  }

  const now = new Date()
  if (match.salesOpen && new Date(match.salesOpen) > now) {
    return NextResponse.json({ error: 'Ticket sales have not opened yet' }, { status: 400 })
  }
  if (match.salesClose && new Date(match.salesClose) < now) {
    return NextResponse.json({ error: 'Ticket sales have closed' }, { status: 400 })
  }

  const remaining = match.capacity - (match.ticketsSold ?? 0)
  if (remaining < quantity) {
    return NextResponse.json({ error: `Only ${remaining} tickets remaining` }, { status: 400 })
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const matchDate = match.matchDate
    ? new Date(match.matchDate).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'TBC'

  const provider = getPaymentProvider('stripe')

  try {
    const checkout = await provider.createCheckout({
      matchId,
      matchTitle: match.title,
      matchDate,
      venue: match.venue,
      customerName,
      customerEmail,
      unitPrice: match.ticketPrice,
      quantity,
      successUrl: `${appUrl}/purchase/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${appUrl}/matches/${match.slug}`,
    })

    return NextResponse.json(checkout)
  } catch (err) {
    console.error('[checkout]', err)
    return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 500 })
  }
}
