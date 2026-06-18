import { headers as getHeaders } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { User, Match } from '../../../payload-types'

export const metadata = {
  title: 'Dashboard – TicketsApp',
}

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const headersList = await getHeaders()
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: headersList })

  if (!user) redirect('/admin/login?redirect=/dashboard')

  const typedUser = user as User
  if (!['super-admin', 'admin'].includes(typedUser.role ?? '')) {
    redirect('/scanner')
  }

  const now = new Date()
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const [matchesResult, paidOrdersResult, totalTicketsResult, todayCheckInsResult] =
    await Promise.all([
      payload.find({
        collection: 'matches',
        where: { status: { in: ['published', 'sold-out'] } },
        sort: 'matchDate',
        limit: 20,
        depth: 0,
      }),
      payload.find({
        collection: 'orders',
        where: { paymentStatus: { equals: 'paid' } },
        limit: 1000,
        depth: 0,
      }),
      payload.find({ collection: 'tickets', limit: 0 }),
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

  const totalRevenue = paidOrdersResult.docs.reduce(
    (acc: number, o: any) => acc + (o.totalAmount ?? 0),
    0,
  )

  const upcomingMatches = (matchesResult.docs as Match[]).filter(
    (m) => m.matchDate && new Date(m.matchDate) >= now,
  )

  const salesPerMatch = (matchesResult.docs as Match[]).map((m) => ({
    title: m.title,
    homeTeam: m.homeTeam,
    awayTeam: m.awayTeam,
    sold: m.ticketsSold ?? 0,
    capacity: m.capacity,
    revenue: (m.ticketsSold ?? 0) * m.ticketPrice,
    matchDate: m.matchDate,
  }))

  const stats = [
    {
      label: 'Total Tickets Sold',
      value: totalTicketsResult.totalDocs.toLocaleString(),
      sub: 'All time',
      color: 'blue',
    },
    {
      label: 'Total Revenue',
      value: `€${totalRevenue.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      sub: 'Paid orders',
      color: 'green',
    },
    {
      label: "Today's Check-ins",
      value: todayCheckInsResult.totalDocs.toLocaleString(),
      sub: new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }),
      color: 'purple',
    },
    {
      label: 'Upcoming Matches',
      value: upcomingMatches.length.toLocaleString(),
      sub: 'Published & on sale',
      color: 'amber',
    },
  ]

  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    purple: 'bg-purple-50 text-purple-700',
    amber: 'bg-amber-50 text-amber-700',
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900">Dashboard</h1>
          <p className="text-zinc-500 text-sm mt-1">
            Welcome back, {typedUser.firstName} {typedUser.lastName}
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/scanner"
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-colors"
          >
            Open Scanner
          </Link>
          <Link
            href="/admin/collections/matches/create"
            className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-semibold px-4 py-2 rounded-xl text-sm transition-colors"
          >
            + New Match
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-2xl border border-zinc-100 p-5">
            <div className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full mb-3 ${colorMap[stat.color]}`}>
              {stat.sub}
            </div>
            <p className="text-2xl font-bold text-zinc-900">{stat.value}</p>
            <p className="text-sm text-zinc-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upcoming Matches */}
        <div className="bg-white rounded-2xl border border-zinc-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="font-bold text-zinc-900">Upcoming Matches</h2>
            <Link href="/admin/collections/matches" className="text-xs text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-zinc-50">
            {upcomingMatches.slice(0, 5).length === 0 && (
              <p className="p-6 text-sm text-zinc-400">No upcoming matches.</p>
            )}
            {upcomingMatches.slice(0, 5).map((m) => {
              const remaining = m.capacity - (m.ticketsSold ?? 0)
              const pct = Math.round(((m.ticketsSold ?? 0) / m.capacity) * 100)
              return (
                <div key={m.id} className="px-6 py-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-semibold text-sm text-zinc-900">{m.title}</p>
                      <p className="text-xs text-zinc-400">
                        {m.matchDate
                          ? new Date(m.matchDate).toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })
                          : 'TBC'}{' '}
                        · {m.venue}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-zinc-500 ml-2 whitespace-nowrap">
                      {remaining} left
                    </span>
                  </div>
                  <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{pct}% sold</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Sales Per Match */}
        <div className="bg-white rounded-2xl border border-zinc-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-100">
            <h2 className="font-bold text-zinc-900">Sales by Match</h2>
          </div>
          <div className="divide-y divide-zinc-50">
            {salesPerMatch.slice(0, 6).length === 0 && (
              <p className="p-6 text-sm text-zinc-400">No data yet.</p>
            )}
            {salesPerMatch.slice(0, 6).map((m) => (
              <div key={m.title} className="px-6 py-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-zinc-900">
                    {m.homeTeam} vs {m.awayTeam}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {m.sold} tickets sold
                  </p>
                </div>
                <span className="text-sm font-bold text-green-700">
                  €{m.revenue.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
