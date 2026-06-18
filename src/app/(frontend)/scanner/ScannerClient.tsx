'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import type { ScanResult, ValidateResponse } from '../../api/tickets/validate/route'

type ScanStatus = 'idle' | 'scanning' | 'processing' | 'result'

interface TicketInfo {
  ticketCode: string
  purchaserName: string
  matchTitle: string
  matchDate: string
  kickoffTime: string
  venue: string
}

interface ScanResultState {
  result: ScanResult
  ticket?: TicketInfo
}

const RESULT_CONFIG: Record<ScanResult, { label: string; color: string; bg: string; icon: string }> = {
  VALID: { label: 'Valid – Entry Granted', color: 'text-green-800', bg: 'bg-green-50 border-green-300', icon: '✅' },
  ALREADY_USED: { label: 'Already Used', color: 'text-red-800', bg: 'bg-red-50 border-red-300', icon: '🚫' },
  INVALID_TOKEN: { label: 'Invalid Ticket', color: 'text-red-800', bg: 'bg-red-50 border-red-300', icon: '❌' },
  WRONG_MATCH_DATE: { label: 'Wrong Match Date', color: 'text-amber-800', bg: 'bg-amber-50 border-amber-300', icon: '📅' },
  MATCH_NOT_ACTIVE: { label: 'Match Not Active', color: 'text-amber-800', bg: 'bg-amber-50 border-amber-300', icon: '⚠️' },
}

export default function ScannerClient() {
  const [status, setStatus] = useState<ScanStatus>('idle')
  const [scanResult, setScanResult] = useState<ScanResultState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [manualToken, setManualToken] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const scannerRef = useRef<any>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processingRef = useRef(false)
  const lastScannedRef = useRef<string | null>(null)

  const processToken = useCallback(async (token: string) => {
    if (processingRef.current) return
    if (token === lastScannedRef.current) return

    processingRef.current = true
    lastScannedRef.current = token
    setStatus('processing')

    try {
      const res = await fetch('/api/tickets/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ token }),
      })

      const data: ValidateResponse = await res.json()
      setScanResult({ result: data.result as ScanResult, ticket: data.ticket as TicketInfo | undefined })
      setStatus('result')

      // Vibrate for feedback
      if (navigator.vibrate) {
        navigator.vibrate(data.result === 'VALID' ? [100, 50, 100] : [300])
      }

      // Auto-reset after delay
      setTimeout(() => {
        setScanResult(null)
        lastScannedRef.current = null
        processingRef.current = false
        setStatus('scanning')
      }, 3000)
    } catch {
      setError('Network error. Retrying...')
      processingRef.current = false
      setTimeout(() => setError(null), 3000)
    }
  }, [])

  const startScanner = useCallback(async () => {
    setStatus('scanning')
    setError(null)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
      }

      // Dynamic import to avoid SSR issues
      const { BrowserMultiFormatReader } = await import('@zxing/browser')
      const reader = new BrowserMultiFormatReader()
      scannerRef.current = reader

      if (videoRef.current) {
        reader.decodeFromVideoElement(videoRef.current, (result, err) => {
          if (result && !processingRef.current) {
            processToken(result.getText())
          }
        })
      }
    } catch (err) {
      setError('Camera access denied. Please allow camera permissions and try again.')
      setStatus('idle')
    }
  }, [processToken])

  const stopScanner = useCallback(() => {
    scannerRef.current?.reset?.()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setStatus('idle')
    setScanResult(null)
    lastScannedRef.current = null
    processingRef.current = false
  }, [])

  useEffect(() => {
    return () => stopScanner()
  }, [stopScanner])

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const token = manualToken.trim()
    if (!token) return
    setManualToken('')
    processToken(token)
  }

  return (
    <div className="space-y-4">
      {/* Camera View */}
      <div className="relative bg-zinc-900 rounded-2xl overflow-hidden aspect-square">
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          playsInline
          muted
        />

        {status === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
            <div className="text-6xl mb-4">📷</div>
            <p className="text-lg font-semibold mb-1">Camera Off</p>
            <p className="text-sm text-zinc-400">Tap Start to begin scanning</p>
          </div>
        )}

        {status === 'scanning' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-56 h-56 border-2 border-white rounded-2xl relative">
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-blue-400 rounded-tl-xl" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-blue-400 rounded-tr-xl" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-blue-400 rounded-bl-xl" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-blue-400 rounded-br-xl" />
              <div className="absolute inset-x-4 top-1/2 h-0.5 bg-blue-400/70 animate-pulse" />
            </div>
          </div>
        )}

        {status === 'processing' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="text-white text-center">
              <svg className="animate-spin w-12 h-12 mx-auto mb-3" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <p className="font-semibold">Validating…</p>
            </div>
          </div>
        )}

        {status === 'result' && scanResult && (() => {
          const cfg = RESULT_CONFIG[scanResult.result]
          return (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 p-4">
              <div className={`w-full max-w-xs rounded-2xl border-2 p-6 text-center ${cfg.bg}`}>
                <div className="text-5xl mb-3">{cfg.icon}</div>
                <p className={`text-xl font-bold mb-2 ${cfg.color}`}>{cfg.label}</p>
                {scanResult.ticket && (
                  <div className="text-sm text-zinc-700 space-y-1 mt-3">
                    <p className="font-semibold">{scanResult.ticket.purchaserName}</p>
                    <p>{scanResult.ticket.ticketCode}</p>
                    <p className="text-xs text-zinc-500">{scanResult.ticket.matchTitle}</p>
                  </div>
                )}
              </div>
            </div>
          )
        })()}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-3">
        {status === 'idle' ? (
          <button
            onClick={startScanner}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            Start Scanner
          </button>
        ) : (
          <button
            onClick={stopScanner}
            className="flex-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-800 font-semibold py-3 rounded-xl transition-colors"
          >
            Stop Scanner
          </button>
        )}
      </div>

      {/* Manual Entry */}
      <div className="bg-white rounded-2xl border border-zinc-100 p-5">
        <h3 className="text-sm font-semibold text-zinc-700 mb-3">Manual Token Entry</h3>
        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <input
            type="text"
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            placeholder="Paste QR token here…"
            className="flex-1 border border-zinc-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={!manualToken.trim() || status === 'processing'}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Check
          </button>
        </form>
      </div>

      {/* Legend */}
      <div className="bg-white rounded-2xl border border-zinc-100 p-5">
        <h3 className="text-sm font-semibold text-zinc-700 mb-3">Scan Results</h3>
        <div className="space-y-2">
          {(Object.entries(RESULT_CONFIG) as [ScanResult, (typeof RESULT_CONFIG)[ScanResult]][]).map(
            ([key, cfg]) => (
              <div key={key} className="flex items-center gap-3 text-sm">
                <span>{cfg.icon}</span>
                <span className={`font-medium ${cfg.color.replace('text-', 'text-')}`}>{cfg.label}</span>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  )
}
