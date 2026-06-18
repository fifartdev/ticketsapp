'use client'

import { useState } from 'react'

interface Props {
  matchId: string
  matchSlug: string
  maxRemaining: number
  ticketPrice: number
}

export default function BuyTicketForm({ matchId, matchSlug, maxRemaining, ticketPrice }: Props) {
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const maxQty = Math.min(maxRemaining, 10)
  const total = (quantity * ticketPrice).toFixed(2)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, customerName, customerEmail, quantity }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Something went wrong.')
        return
      }

      window.location.href = data.url
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-zinc-700 mb-1" htmlFor="name">
          Full Name
        </label>
        <input
          id="name"
          type="text"
          required
          minLength={2}
          maxLength={100}
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="John Smith"
          className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 mb-1" htmlFor="email">
          Email Address
        </label>
        <input
          id="email"
          type="email"
          required
          value={customerEmail}
          onChange={(e) => setCustomerEmail(e.target.value)}
          placeholder="john@example.com"
          className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <p className="text-xs text-zinc-400 mt-1">Your QR ticket will be sent to this address.</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 mb-1" htmlFor="qty">
          Quantity
        </label>
        <select
          id="qty"
          value={quantity}
          onChange={(e) => setQuantity(parseInt(e.target.value))}
          className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n} ticket{n > 1 ? 's' : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-zinc-50 rounded-xl p-4 flex items-center justify-between">
        <span className="text-sm text-zinc-600">Total</span>
        <span className="text-2xl font-bold text-zinc-900">€{total}</span>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-4 rounded-xl transition-colors text-base flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Redirecting to payment…
          </>
        ) : (
          <>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <rect x="1" y="5" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <path d="M1 9h18" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            Pay €{total} with Stripe
          </>
        )}
      </button>

      <p className="text-xs text-center text-zinc-400">
        Secured by Stripe. We never store your payment details.
      </p>
    </form>
  )
}
