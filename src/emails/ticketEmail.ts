export interface TicketEmailData {
  purchaserName: string
  purchaserEmail: string
  matchTitle: string
  homeTeam: string
  awayTeam: string
  venue: string
  matchDate: string
  kickoffTime: string
  ticketCode: string
  qrDataUrl: string
  appUrl: string
}

export function buildTicketEmailHtml(data: TicketEmailData): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Ticket – ${data.matchTitle}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f4f4f5; color: #18181b; }
    .wrapper { max-width: 600px; margin: 32px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,.08); }
    .header { background: linear-gradient(135deg, #1e3a5f 0%, #0f6cbd 100%); padding: 40px 32px; text-align: center; }
    .header h1 { color: #fff; font-size: 26px; font-weight: 700; margin-bottom: 4px; }
    .header p { color: rgba(255,255,255,.75); font-size: 14px; }
    .vs-badge { display: inline-flex; align-items: center; gap: 12px; background: rgba(255,255,255,.15); border-radius: 50px; padding: 10px 24px; margin-top: 20px; }
    .vs-badge .team { color: #fff; font-size: 18px; font-weight: 700; }
    .vs-badge .separator { color: rgba(255,255,255,.6); font-size: 14px; font-weight: 500; }
    .body { padding: 32px; }
    .greeting { font-size: 16px; color: #3f3f46; margin-bottom: 24px; }
    .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 28px; }
    .detail-card { background: #f4f4f5; border-radius: 10px; padding: 14px 16px; }
    .detail-card .label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; color: #71717a; margin-bottom: 4px; }
    .detail-card .value { font-size: 15px; font-weight: 600; color: #18181b; }
    .ticket-box { background: #18181b; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 28px; }
    .ticket-box .code-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .1em; color: #71717a; margin-bottom: 6px; }
    .ticket-box .code { font-size: 22px; font-weight: 800; color: #ffffff; font-family: 'Courier New', monospace; letter-spacing: .05em; }
    .qr-section { text-align: center; padding: 20px 0 28px; }
    .qr-section p { font-size: 13px; color: #71717a; margin-top: 12px; }
    .qr-section img { border-radius: 8px; border: 4px solid #e4e4e7; }
    .info-box { background: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; padding: 16px; margin-bottom: 20px; }
    .info-box p { font-size: 13px; color: #9a3412; line-height: 1.5; }
    .footer { background: #f4f4f5; padding: 24px 32px; text-align: center; border-top: 1px solid #e4e4e7; }
    .footer p { font-size: 12px; color: #a1a1aa; line-height: 1.6; }
    @media (max-width: 480px) {
      .details-grid { grid-template-columns: 1fr; }
      .body { padding: 20px; }
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>Your Ticket is Ready!</h1>
      <p>${data.matchTitle}</p>
      <div class="vs-badge">
        <span class="team">${data.homeTeam}</span>
        <span class="separator">vs</span>
        <span class="team">${data.awayTeam}</span>
      </div>
    </div>
    <div class="body">
      <p class="greeting">Hi <strong>${data.purchaserName}</strong>,<br/>Your ticket for the upcoming match has been confirmed. Present the QR code at the gate on match day.</p>

      <div class="details-grid">
        <div class="detail-card">
          <div class="label">Venue</div>
          <div class="value">${data.venue}</div>
        </div>
        <div class="detail-card">
          <div class="label">Match Date</div>
          <div class="value">${data.matchDate}</div>
        </div>
        <div class="detail-card">
          <div class="label">Kick-off</div>
          <div class="value">${data.kickoffTime}</div>
        </div>
        <div class="detail-card">
          <div class="label">Ticket Holder</div>
          <div class="value">${data.purchaserName}</div>
        </div>
      </div>

      <div class="ticket-box">
        <div class="code-label">Ticket Code</div>
        <div class="code">${data.ticketCode}</div>
      </div>

      <div class="qr-section">
        <img src="${data.qrDataUrl}" width="200" height="200" alt="QR Code" />
        <p>Scan this QR code at the entrance gate</p>
      </div>

      <div class="info-box">
        <p>⚠️ <strong>Important:</strong> This ticket is valid only for the match listed above. Each QR code can only be scanned once. Please arrive at least 30 minutes before kick-off.</p>
      </div>
    </div>
    <div class="footer">
      <p>This email was sent to ${data.purchaserEmail}. If you have questions, contact us at support.</p>
      <p style="margin-top:8px;">© ${new Date().getFullYear()} Tickets Platform. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`
}
