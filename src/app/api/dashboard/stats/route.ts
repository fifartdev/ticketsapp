import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { User } from '../../../../payload-types'

export async function GET(req: NextRequest) {
  const payload = await getPayload({ config })

  const { user } = await payload.auth({ headers: req.headers })
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const typedUser = user as User
  if (!['super-admin', 'admin'].includes(typedUser.role ?? '')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const [matchesResult, ordersResult, ticketsResult, checkInsToday] = await Promise.all([
    payload.find({
      collection: 'matches',
      where: { status: { equals: 'published' } },
      limit: 100,
      sort: 'matchDate',
    }),
    payload.find({
      collection: 'orders',
      where: { paymentStatus: { equals: 'paid' } },
      limit: 0,
    }),
    payload.find({
      collection: 'tickets',
      limit: 0,
    }),
    payload.find({
      collection: 'check-ins',
      where: {
        scannedAt: {
          greater_than_equal: today.toISOString(),
          less_than: tomorrow.toISOString(),
        },
      },
      limit: 0,
    }),
  ])

  const totalRevenue = ordersResult.docs.reduce((acc: number, o: any) => acc + (o.totalAmount ?? 0), 0)

  const upcomingMatches = matchesResult.docs.filter((m: any) => {
    if (!m.matchDate) return false
    return new Date(m.matchDate) >= new Date()
  }).slice(0, 5)

  const salesPerMatch = matchesResult.docs.map((m: any) => ({
    matchId: m.id,
    matchTitle: m.title,
    ticketsSold: m.ticketsSold ?? 0,
    capacity: m.capacity,
    revenue: (m.ticketsSold ?? 0) * m.ticketPrice,
  }))

  return NextResponse.json({
    totalTicketsSold: ticketsResult.totalDocs,
    totalRevenue,
    todayCheckIns: checkInsToday.totalDocs,
    upcomingMatches,
    salesPerMatch,
  })
}
