import { getPayload } from 'payload'
import config from '@payload-config'
import Link from 'next/link'
import type { Match } from '../../payload-types'

export const revalidate = 60

export default async function HomePage() {
  const payload = await getPayload({ config })

  const { docs: matches } = await payload.find({
    collection: 'matches',
    where: {
      status: { equals: 'published' },
      matchDate: { greater_than_equal: new Date().toISOString() },
    },
    sort: 'matchDate',
    limit: 6,
    depth: 0,
  })

  return (
    <div className="max-w-6xl mx-auto px-4 py-16">
      {/* Hero */}
      <section className="text-center mb-20">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-sm font-semibold px-4 py-2 rounded-full mb-6">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          Tickets On Sale Now
        </div>
        <h1 className="text-5xl sm:text-6xl font-bold text-zinc-900 leading-tight mb-6">
          Your Match,<br />Your Seat.
        </h1>
        <p className="text-xl text-zinc-500 max-w-xl mx-auto mb-10">
          Buy tickets securely online. Get your QR code instantly by email.
        </p>
        <Link href="/matches" className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-4 rounded-xl text-lg transition-colors shadow-lg shadow-blue-200">
          Browse Matches
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5 10h10M12 7l3 3-3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </Link>
      </section>

      {/* Upcoming Matches */}
      {matches.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold text-zinc-900 mb-8">Upcoming Matches</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(matches as Match[]).map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        </section>
      )}

      {/* Features */}
      <section className="mt-24 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
        {[
          { icon: '⚡', title: 'Instant Delivery', desc: 'QR code sent to your email the moment payment completes.' },
          { icon: '🔒', title: 'Secure Payments', desc: 'Powered by Stripe. Your card details never touch our servers.' },
          { icon: '📱', title: 'Gate-Ready QR', desc: 'Simply show your email or screenshot at the entrance.' },
        ].map((f) => (
          <div key={f.title} className="bg-white rounded-2xl p-8 border border-zinc-100 shadow-sm">
            <div className="text-4xl mb-4">{f.icon}</div>
            <h3 className="font-bold text-zinc-900 mb-2">{f.title}</h3>
            <p className="text-zinc-500 text-sm leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </section>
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
        <div className="flex items-center gap-2 text-sm text-zinc-500 mb-3">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1a6 6 0 1 0 0 12A6 6 0 0 0 7 1zm0 2v4l2.5 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          {matchDate} · {match.kickoffTime}
        </div>
        <div className="flex items-center gap-2 text-sm text-zinc-500 mb-4">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 7.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" stroke="currentColor" strokeWidth="1.5" /><path d="M7 1C4.24 1 2 3.24 2 6c0 3.75 5 8 5 8s5-4.25 5-8c0-2.76-2.24-5-5-5z" stroke="currentColor" strokeWidth="1.5" /></svg>
          {match.venue}
        </div>
        <div className="flex items-center justify-between">
          <span className="font-bold text-xl text-zinc-900">€{match.ticketPrice.toFixed(2)}</span>
          {soldOut ? (
            <span className="text-xs font-semibold bg-red-50 text-red-600 px-3 py-1 rounded-full">Sold Out</span>
          ) : (
            <span className="text-xs font-semibold bg-green-50 text-green-600 px-3 py-1 rounded-full">{remaining} left</span>
          )}
        </div>
      </div>
    </Link>
  )
}
