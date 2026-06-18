import React from 'react'
import './styles.css'

export const metadata = {
  title: 'Tickets – Buy Your Match Tickets Online',
  description: 'Purchase tickets for upcoming matches. Fast, secure, and easy.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="bg-white border-b border-zinc-200 sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2 font-bold text-xl text-blue-700">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <rect width="28" height="28" rx="8" fill="#1d4ed8" />
                <path d="M7 14h14M14 7l7 7-7 7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              TicketsApp
            </a>
            <nav className="flex items-center gap-4 text-sm font-medium text-zinc-600">
              <a href="/matches" className="hover:text-blue-600 transition-colors">Matches</a>
              <a href="/scanner" className="hover:text-blue-600 transition-colors">Scanner</a>
              <a href="/admin" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">Admin</a>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="bg-white border-t border-zinc-200 mt-20">
          <div className="max-w-6xl mx-auto px-4 py-8 text-center text-sm text-zinc-400">
            © {new Date().getFullYear()} TicketsApp. All rights reserved.
          </div>
        </footer>
      </body>
    </html>
  )
}
