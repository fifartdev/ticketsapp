import crypto from 'crypto'
import { v4 as uuidv4 } from 'uuid'
import QRCode from 'qrcode'

export function generateTicketCode(): string {
  const year = new Date().getFullYear()
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase()
  return `TKT-${year}-${rand}`
}

export function generateQrToken(): string {
  return uuidv4()
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export async function generateQrDataUrl(token: string): Promise<string> {
  return QRCode.toDataURL(token, {
    errorCorrectionLevel: 'H',
    width: 300,
    margin: 2,
    color: { dark: '#000000', light: '#FFFFFF' },
  })
}

export async function generateQrBuffer(token: string): Promise<Buffer> {
  return QRCode.toBuffer(token, {
    errorCorrectionLevel: 'H',
    width: 400,
    margin: 2,
  })
}
