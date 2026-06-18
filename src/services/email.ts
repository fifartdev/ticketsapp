import { Resend } from 'resend'
import { buildTicketEmailHtml, type TicketEmailData } from '../emails/ticketEmail'

const getResend = () => {
  const key = process.env.RESEND_API_KEY
  if (!key) throw new Error('RESEND_API_KEY is not set')
  return new Resend(key)
}

export async function sendTicketEmail(data: TicketEmailData): Promise<void> {
  const resend = getResend()
  const from = process.env.EMAIL_FROM || 'tickets@yourdomain.com'

  const html = buildTicketEmailHtml(data)

  const { error } = await resend.emails.send({
    from,
    to: data.purchaserEmail,
    subject: `Your Ticket: ${data.homeTeam} vs ${data.awayTeam} – ${data.matchDate}`,
    html,
  })

  if (error) {
    throw new Error(`Failed to send ticket email: ${error.message}`)
  }
}
