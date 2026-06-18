export interface CreateCheckoutParams {
  matchId: string
  matchTitle: string
  matchDate: string
  venue: string
  customerName: string
  customerEmail: string
  unitPrice: number
  quantity: number
  successUrl: string
  cancelUrl: string
}

export interface CheckoutResult {
  sessionId: string
  url: string
}

export interface WebhookVerifyResult {
  event: string
  paymentReference: string
  customerEmail: string
  customerName: string
  amountTotal: number
  metadata: Record<string, string>
}

export interface RefundParams {
  paymentReference: string
  amount?: number
  reason?: string
}

export interface RefundResult {
  refundId: string
  status: string
}

export interface PaymentProvider {
  createCheckout(params: CreateCheckoutParams): Promise<CheckoutResult>
  verifyWebhook(payload: string | Buffer, signature: string): Promise<WebhookVerifyResult>
  refund(params: RefundParams): Promise<RefundResult>
}
