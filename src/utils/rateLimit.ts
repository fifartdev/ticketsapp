import { RateLimiterMemory } from 'rate-limiter-flexible'
import type { NextRequest } from 'next/server'

const checkoutLimiter = new RateLimiterMemory({
  keyPrefix: 'checkout',
  points: 5,
  duration: 60,
})

const scanLimiter = new RateLimiterMemory({
  keyPrefix: 'scan',
  points: 60,
  duration: 60,
})

const apiLimiter = new RateLimiterMemory({
  keyPrefix: 'api',
  points: 100,
  duration: 60,
})

export async function rateLimitCheckout(req: NextRequest): Promise<boolean> {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '127.0.0.1'
  try {
    await checkoutLimiter.consume(ip)
    return true
  } catch {
    return false
  }
}

export async function rateLimitScan(req: NextRequest): Promise<boolean> {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '127.0.0.1'
  try {
    await scanLimiter.consume(ip)
    return true
  } catch {
    return false
  }
}

export async function rateLimitApi(req: NextRequest): Promise<boolean> {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '127.0.0.1'
  try {
    await apiLimiter.consume(ip)
    return true
  } catch {
    return false
  }
}
