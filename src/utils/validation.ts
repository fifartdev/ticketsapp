import { z } from 'zod'

export const checkoutSchema = z.object({
  matchId: z.string().min(1),
  customerName: z.string().min(2).max(100),
  customerEmail: z.string().email(),
  quantity: z.number().int().min(1).max(10).default(1),
})

export const validateTicketSchema = z.object({
  token: z.string().uuid(),
})

export const checkinSchema = z.object({
  token: z.string().uuid(),
  deviceInfo: z.string().optional(),
})

export type CheckoutInput = z.infer<typeof checkoutSchema>
export type ValidateTicketInput = z.infer<typeof validateTicketSchema>
export type CheckinInput = z.infer<typeof checkinSchema>
