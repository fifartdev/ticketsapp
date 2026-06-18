# AGENT.md — Ticket Management Platform

Complete reference for AI agents and contributors working in this codebase.

---

## Project Identity

A sports-club ticket management platform built on a single Next.js 15 + Payload CMS 3.x application.
No monorepo. No separate backend. Everything lives under one `src/`.

**Live stack:** Next.js 15 (App Router) · Payload CMS 3.x · TypeScript · TailwindCSS v4 · Neon PostgreSQL · Stripe · Resend · Vercel

---

## Directory Map

```
src/
├── access/
│   └── roles.ts              # RBAC helpers: isSuperAdmin, isAdmin, isStaff + Access fns
├── app/
│   ├── (frontend)/           # Public-facing Next.js pages
│   │   ├── layout.tsx        # Root layout with nav + footer
│   │   ├── styles.css        # Tailwind v4 global import
│   │   ├── page.tsx          # Home: hero + live match cards
│   │   ├── matches/
│   │   │   ├── page.tsx      # Match listing (upcoming / past)
│   │   │   └── [slug]/
│   │   │       ├── page.tsx        # Match detail + capacity bar
│   │   │       └── BuyTicketForm.tsx  # 'use client' → Stripe redirect
│   │   ├── purchase/success/page.tsx  # Post-payment confirmation
│   │   ├── scanner/
│   │   │   ├── page.tsx        # Auth guard (gatekeeper+), SSR
│   │   │   └── ScannerClient.tsx  # 'use client' ZXing camera scanner
│   │   └── dashboard/page.tsx  # Admin-only stats + match sales
│   ├── (payload)/            # Payload admin panel (do not modify)
│   │   └── admin/[[...segments]]/
│   └── api/                  # Next.js API Routes
│       ├── checkout/route.ts          # POST: create Stripe checkout session
│       ├── webhooks/stripe/route.ts   # POST: Stripe webhook fulfillment
│       ├── tickets/
│       │   ├── validate/route.ts      # POST: validate token (unauthenticated)
│       │   └── checkin/route.ts       # POST: mark ticket used (staff auth)
│       └── dashboard/stats/route.ts   # GET: aggregate stats (admin auth)
├── collections/
│   ├── Users.ts     # firstName, lastName, email, role → JWT
│   ├── Matches.ts   # title, slug, teams, venue, dates, price, capacity, status
│   ├── Orders.ts    # customerName, email, match, paymentStatus, paymentReference
│   ├── Tickets.ts   # ticketCode, qrToken, qrHash, purchaser, match, checkedIn
│   ├── CheckIns.ts  # ticket, match, scannerUser, scannedAt, scannerDevice
│   └── Media.ts     # Payload default
├── emails/
│   └── ticketEmail.ts   # buildTicketEmailHtml(data) — self-contained HTML
├── lib/
│   └── qrcode.ts    # generateTicketCode, generateQrToken, hashToken, generateQrDataUrl
├── middleware.ts    # Security headers on every request
├── payload.config.ts
├── payload-types.ts  # Auto-generated — never edit by hand
├── services/
│   ├── email.ts     # sendTicketEmail(data) via Resend
│   ├── payment.ts   # getPaymentProvider(name) — provider registry
│   ├── stripe.ts    # stripeProvider implementing PaymentProvider
│   └── tickets.ts   # fulfillOrder() — orchestrates order → ticket → QR → email
├── types/
│   └── payment.ts   # PaymentProvider interface + param/result types
└── utils/
    ├── rateLimit.ts   # rateLimitCheckout / rateLimitScan / rateLimitApi
    └── validation.ts  # Zod schemas: checkoutSchema, validateTicketSchema, checkinSchema

tests/
├── unit/
│   ├── qrcode.spec.ts      # generateTicketCode, generateQrToken, hashToken, QR data URL
│   ├── validation.spec.ts  # checkoutSchema, validateTicketSchema
│   ├── roles.spec.ts       # isSuperAdmin, isAdmin, isStaff
│   └── webhook.spec.ts     # stripeProvider interface + error paths
└── int/
    └── api.int.spec.ts     # payment registry + skipped DB tests
```

---

## Key Concepts

### Roles
Three roles stored in JWT (`saveToJWT: true`):

| Role | Access |
|------|--------|
| `super-admin` | Everything, including changing user roles |
| `admin` | Create/edit matches, view orders, view dashboard |
| `gatekeeper` | Scanner app only |

Access helpers are in [src/access/roles.ts](src/access/roles.ts). Always use them — never inline role checks.

### Ticket Lifecycle
```
Visitor → BuyTicketForm → POST /api/checkout → Stripe Checkout
                                                      ↓
                             Stripe fires POST /api/webhooks/stripe
                                                      ↓
                              fulfillOrder() in src/services/tickets.ts
                                   ├── idempotency check (paymentReference)
                                   ├── payload.create orders
                                   ├── payload.create tickets (one per quantity)
                                   │     ├── ticketCode = TKT-YYYY-XXXXXXXX
                                   │     ├── qrToken = UUID v4 (embedded in QR)
                                   │     └── qrHash = SHA-256(qrToken) (DB lookup key)
                                   ├── generateQrDataUrl(qrToken)
                                   └── sendTicketEmail(...)  ← Resend
```

### QR Security Model
- `qrToken` — UUID v4, embedded in QR code, sent to customer
- `qrHash` — SHA-256 hash of qrToken, stored in DB, indexed, used for lookup
- **Never** store raw tokens in QR code URLs or expose DB IDs
- Validation path: scan token → hash it → find ticket by hash → validate

### Payment Provider Abstraction
`src/types/payment.ts` defines the `PaymentProvider` interface:
```ts
interface PaymentProvider {
  createCheckout(params): Promise<CheckoutResult>
  verifyWebhook(payload, signature): Promise<WebhookVerifyResult>
  refund(params): Promise<RefundResult>
}
```
`src/services/payment.ts` holds the registry. To add Viva Payments:
1. Create `src/services/viva.ts` implementing `PaymentProvider`
2. Register it: `providers['viva'] = vivaProvider`
3. Pass `'viva'` to `getPaymentProvider()`

### Scanner App
- Route: `/scanner`
- Auth guard in `page.tsx` (server component) — redirects to `/admin/login` if unauthenticated
- Camera via `@zxing/browser` — dynamically imported to avoid SSR crash
- Checkin flow: scan → `POST /api/tickets/checkin` (sends auth cookie) → update ticket + create CheckIn record
- Five result states: `VALID` · `ALREADY_USED` · `INVALID_TOKEN` · `WRONG_MATCH_DATE` · `MATCH_NOT_ACTIVE`
- **A ticket is valid ONLY if `matchDate === today` (UTC date string comparison)**

---

## Critical Rules

### 1. Never edit `payload-types.ts`
It is auto-generated. After any schema change run:
```bash
pnpm run generate:types
```

### 2. Pass `req` in all Payload hooks
Missing `req` in nested operations breaks transaction atomicity:
```ts
// ✅ correct
await payload.create({ collection: 'check-ins', data: {...}, req })

// ❌ wrong — separate transaction, can corrupt data
await payload.create({ collection: 'check-ins', data: {...} })
```

### 3. Use `context: { skipHooks: true }` on self-updates
When a hook updates the same document it was triggered from, set `context: { skipHooks: true }` to prevent infinite loops.

### 4. Always use numeric IDs with Payload PostgreSQL
Payload + PostgreSQL uses `number` for IDs. Stripe metadata stores them as strings — coerce with `Number(matchId)` before passing to Payload operations. See `src/services/tickets.ts`.

### 5. Never trust client input
All API route inputs go through Zod schemas in `src/utils/validation.ts` before any DB operation.

### 6. Rate limiting is in-memory
`rate-limiter-flexible` uses in-memory storage. On multi-instance deploys, swap to Redis via `RateLimiterRedis`. The interface in `src/utils/rateLimit.ts` makes this a drop-in change.

---

## Environment Variables

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URI` | ✅ | Neon PostgreSQL connection string |
| `PAYLOAD_SECRET` | ✅ | Min 32 chars random string |
| `NEXT_PUBLIC_APP_URL` | ✅ | Full URL (no trailing slash) |
| `STRIPE_SECRET_KEY` | ✅ | Server-only |
| `STRIPE_WEBHOOK_SECRET` | ✅ | From Stripe dashboard |
| `NEXT_PUBLIC_STRIPE_KEY` | ✅ | Public key for client |
| `RESEND_API_KEY` | ✅ | |
| `EMAIL_FROM` | ✅ | Must be verified in Resend |

---

## Running Locally

```bash
# Install
pnpm install

# Dev server
pnpm dev

# Type check
npx tsc --noEmit

# Unit + integration tests
pnpm test:int

# Generate Payload types after schema changes
pnpm run generate:types

# Build for production
pnpm build
```

---

## Testing

Test runner: **Vitest** (not Jest, not Playwright for unit tests).

```
tests/unit/qrcode.spec.ts      — pure functions, no mocks needed
tests/unit/validation.spec.ts  — Zod schema contracts
tests/unit/roles.spec.ts       — RBAC helper functions
tests/unit/webhook.spec.ts     — payment provider interface + error paths
tests/int/api.int.spec.ts      — DB tests skip if DATABASE_URI not set
```

Playwright e2e tests live in `tests/e2e/` and are excluded from vitest config.

---

## Deployment (Vercel)

`vercel.json` configures:
- Region: `fra1` (Frankfurt)
- Function timeouts: webhook 30s, checkout 15s, checkin 10s
- Build: `pnpm run build`

Stripe webhook endpoint to register:
```
https://<your-domain>/api/webhooks/stripe
Event: checkout.session.completed
```

---

## Common Tasks

**Add a new match field:**
1. Edit `src/collections/Matches.ts`
2. Run `pnpm run generate:types`
3. Update any pages/services that use `Match` type

**Add a second payment provider:**
1. Create `src/services/viva.ts` implementing `PaymentProvider`
2. Add to registry in `src/services/payment.ts`
3. Pass `'viva'` to `getPaymentProvider()`

**Change rate limits:**
Edit `src/utils/rateLimit.ts` — `points` = max requests, `duration` = window in seconds.

**Add a new scanner result state:**
1. Add to `ScanResult` type in `src/app/api/tickets/validate/route.ts`
2. Add to `RESULT_CONFIG` in `src/app/(frontend)/scanner/ScannerClient.tsx`
3. Add handling logic in `src/app/api/tickets/checkin/route.ts`
