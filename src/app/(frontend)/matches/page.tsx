import { getPayload } from 'payload'
import config from '@payload-config'
import Link from 'next/link'
import type { Match } from '../../../payload-types'

export const revalidate = 30

export const metadata = {
  title: 'Matches – TicketsApp',
  description: 'Browse and purchase tickets for upcoming matches.',
}

export default async function MatchesPage() {
  const payload = await getPayload({ config })

  const { docs: matches } = await payload.find({
    collection: 'matches',
    where: { status: { in: ['published', 'sold-out'] } },
    sort: 'matchDate',
    limit: 50,
    depth: 0,
  })

  const upcoming = (matches as Match[]).filter(
    (m) => m.matchDate && new Date(m.matchDate) >= new Date(),
  )
  const past = (matches as Match[]).filter(
    (m) => m.matchDate && new Date(m.matchDate) < new Date(),
  )

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-zinc-900 mb-2">Matches</h1>
      <p className="text-zinc-500 mb-10">Select a match to purchase your ticket.</p>

      {upcoming.length === 0 && (
        <div className="text-center py-20 text-zinc-400">
          <p className="text-5xl mb-4">🏟️</p>
          <p className="text-lg font-medium">No upcoming matches at the moment.</p>
          <p className="text-sm mt-2">Check back soon!</p>
        </div>
      )}

      {upcoming.length > 0 && (
        <section className="mb-16">
          <h2 className="text-lg font-semibold text-zinc-700 mb-5 uppercase tracking-wide text-sm">
            Upcoming
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcoming.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section className="opacity-60">
          <h2 className="text-sm font-semibold text-zinc-500 mb-5 uppercase tracking-wide">
            Past Matches
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {past.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function MatchCard({ match }: { match: Match }) {
  const matchDate = match.matchDate
    ? new Date(match.matchDate).toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'TBC'

  const remaining = match.capacity - (match.ticketsSold ?? 0)
  const soldOut = match.status === 'sold-out' || remaining <= 0

  return (
    <Link
      href={`/matches/${match.slug}`}
      className="group bg-white rounded-2xl border border-zinc-100 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
    >
      <div className="bg-linear-to-br from-blue-700 to-blue-900 p-6">
        <div className="flex items-center justify-between text-white">
          <div className="text-center flex-1">
            <p className="text-xs text-blue-200 mb-1 uppercase tracking-wide">Home</p>
            <p className="font-bold text-lg leading-tight">{match.homeTeam}</p>
          </div>
          <div className="px-4 text-blue-300 font-black text-xl">VS</div>
          <div className="text-center flex-1">
            <p className="text-xs text-blue-200 mb-1 uppercase tracking-wide">Away</p>
            <p className="font-bold text-lg leading-tight">{match.awayTeam}</p>
          </div>
        </div>
      </div>
      <div className="p-5">
        <p className="text-sm text-zinc-500 mb-1">
          {matchDate} · {match.kickoffTime}
        </p>
        <p className="text-sm text-zinc-500 mb-4">{match.venue}</p>
        <div className="flex items-center justify-between">
          <span className="font-bold text-xl text-zinc-900">€{match.ticketPrice.toFixed(2)}</span>
          {soldOut ? (
            <span className="text-xs font-semibold bg-red-50 text-red-600 px-3 py-1 rounded-full">
              Sold Out
            </span>
          ) : (
            <span className="text-xs font-semibold bg-green-50 text-green-600 px-3 py-1 rounded-full">
              {remaining} left
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
