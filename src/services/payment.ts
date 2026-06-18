import type { PaymentProvider } from '../types/payment'
import { stripeProvider } from './stripe'

// Registry for payment providers — add Viva here later
const providers: Record<string, PaymentProvider> = {
  stripe: stripeProvider,
}

export function getPaymentProvider(name: string = 'stripe'): PaymentProvider {
  const provider = providers[name]
  if (!provider) throw new Error(`Payment provider "${name}" not registered`)
  return provider
}

export { stripeProvider }
