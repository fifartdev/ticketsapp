import Link from 'next/link'

export const metadata = {
  title: 'Purchase Confirmed – TicketsApp',
}

export default function PurchaseSuccessPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center">
      <div className="bg-white rounded-3xl border border-zinc-100 shadow-sm p-10">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
            <path d="M10 20l7 7 13-14" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-3">Payment Confirmed!</h1>
        <p className="text-zinc-500 mb-6 leading-relaxed">
          Your ticket has been issued and a confirmation email with your QR code is on its way. Check your inbox (and spam folder).
        </p>
        <div className="bg-zinc-50 rounded-xl p-4 text-sm text-zinc-500 mb-8">
          <p>🎟️ Present the QR code from your email at the gate on match day.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/matches"
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            Browse More Matches
          </Link>
          <Link
            href="/"
            className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  )
}
