import { getPayload } from 'payload'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import type { Match } from '../../../../payload-types'
import BuyTicketForm from './BuyTicketForm'

export const revalidate = 30

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'matches',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const match = docs[0] as Match | undefined
  if (!match) return {}
  return {
    title: `${match.homeTeam} vs ${match.awayTeam} – TicketsApp`,
    description: `Buy tickets for ${match.title} at ${match.venue}.`,
  }
}

export default async function MatchDetailPage({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'matches',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })

  const match = docs[0] as Match | undefined
  if (!match) notFound()

  const matchDate = match.matchDate
    ? new Date(match.matchDate).toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'TBC'

  const remaining = match.capacity - (match.ticketsSold ?? 0)
  const soldOut = match.status === 'sold-out' || remaining <= 0
  const now = new Date()
  const salesOpen = match.salesOpen ? new Date(match.salesOpen) <= now : true
  const salesClosed = match.salesClose ? new Date(match.salesClose) < now : false
  const canBuy = match.status === 'published' && salesOpen && !salesClosed && !soldOut

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      {/* Match Header */}
      <div className="bg-linear-to-br from-blue-700 to-blue-900 rounded-3xl p-8 md:p-12 text-white mb-8">
        <p className="text-blue-200 text-sm mb-4 uppercase tracking-widest">Match</p>
        <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-0 justify-between mb-6">
          <div className="text-center sm:text-left flex-1">
            <p className="text-sm text-blue-300 uppercase tracking-wide mb-1">Home</p>
            <h2 className="text-3xl md:text-4xl font-black">{match.homeTeam}</h2>
          </div>
          <div className="text-5xl font-black text-blue-300 sm:px-12">VS</div>
          <div className="text-center sm:text-right flex-1">
            <p className="text-sm text-blue-300 uppercase tracking-wide mb-1">Away</p>
            <h2 className="text-3xl md:text-4xl font-black">{match.awayTeam}</h2>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Date', value: matchDate },
            { label: 'Kick-off', value: match.kickoffTime },
            { label: 'Venue', value: match.venue },
            { label: 'Price', value: `€${match.ticketPrice.toFixed(2)}` },
          ].map((item) => (
            <div key={item.label} className="bg-white/10 rounded-xl p-3">
              <p className="text-xs text-blue-200 uppercase tracking-wide mb-1">{item.label}</p>
              <p className="font-semibold">{item.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Availability Bar */}
      <div className="bg-white rounded-2xl border border-zinc-100 p-5 mb-8">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-zinc-600">Tickets Available</span>
          <span className="text-sm font-bold text-zinc-900">
            {remaining} / {match.capacity}
          </span>
        </div>
        <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 rounded-full transition-all"
            style={{ width: `${Math.min(100, ((match.ticketsSold ?? 0) / match.capacity) * 100)}%` }}
          />
        </div>
        {soldOut && (
          <p className="text-red-600 text-sm font-semibold mt-2">This match is sold out.</p>
        )}
      </div>

      {/* Buy Form */}
      {canBuy && (
        <div className="bg-white rounded-2xl border border-zinc-100 p-6 md:p-8">
          <h3 className="text-xl font-bold text-zinc-900 mb-6">Buy Tickets</h3>
          <BuyTicketForm
            matchId={String(match.id)}
            matchSlug={match.slug}
            maxRemaining={remaining}
            ticketPrice={match.ticketPrice}
          />
        </div>
      )}

      {!canBuy && !soldOut && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-amber-800">
          {!salesOpen
            ? `Ticket sales open on ${match.salesOpen ? new Date(match.salesOpen).toLocaleString('en-GB') : 'TBC'}.`
            : salesClosed
              ? 'Ticket sales have closed for this match.'
              : 'Tickets are currently unavailable.'}
        </div>
      )}

      {match.description && (
        <div className="bg-white rounded-2xl border border-zinc-100 p-6 mt-6">
          <h3 className="font-bold text-zinc-900 mb-3">About this match</h3>
          <p className="text-zinc-600 leading-relaxed">{match.description}</p>
        </div>
      )}
    </div>
  )
}
