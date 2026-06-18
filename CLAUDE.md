# Claude Code

This project uses the Payload CMS skill at `.claude/skills/payload/`.
Start with `.claude/skills/payload/SKILL.md` for a quick reference, then see `.claude/skills/payload/reference/` for detailed docs.

---

## Project: Ticket Management Platform

Single Next.js 15 + Payload CMS 3.x app (no monorepo). Sports-club ticket sales, QR-based gate scanning, Stripe payments, Resend emails.

**Stack:** Next.js 15 · Payload 3.x · TypeScript · TailwindCSS v4 · Neon PostgreSQL · Stripe · Resend · Vercel

For the complete technical reference see [AGENT.md](AGENT.md).

---

## Behaviour Rules

### Always
- Run `pnpm run generate:types` after any Payload collection schema change
- Use `src/access/roles.ts` helpers (`adminOrSuperAdmin`, `staffAccess`, etc.) for all access control — never inline role strings
- Pass `req` to all nested Payload operations inside hooks (transaction atomicity)
- Validate all API inputs through Zod schemas in `src/utils/validation.ts`
- Use `Number(id)` when passing Stripe metadata IDs to Payload (PostgreSQL uses numeric IDs)

### Never
- Edit `src/payload-types.ts` by hand — it is auto-generated
- Create a separate backend or monorepo — everything lives in this single app
- Store raw DB IDs in QR codes — only `qrToken` (UUID v4); lookup is via `qrHash` (SHA-256)
- Skip `context: { skipHooks: true }` when a hook updates the same document it was triggered from
- Add `overrideAccess: true` to user-facing API route operations (it is the default; pass `overrideAccess: false` to enforce RBAC)

---

## Collections

| Slug | Purpose |
|---|---|
| `users` | Auth + roles (`super-admin`, `admin`, `gatekeeper`) |
| `matches` | Match metadata, capacity, ticket price, sales window |
| `orders` | One per Stripe checkout, idempotency via `paymentReference` |
| `tickets` | One per seat; holds `qrToken` + `qrHash` |
| `check-ins` | Immutable audit log created on each gate scan |
| `media` | Payload default upload collection |

---

## API Routes (custom, not Payload)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/checkout` | None | Create Stripe checkout session |
| POST | `/api/webhooks/stripe` | Stripe sig | Fulfill order after payment |
| POST | `/api/tickets/validate` | None | Read-only ticket check |
| POST | `/api/tickets/checkin` | Staff cookie | Mark ticket used + create CheckIn |
| GET | `/api/dashboard/stats` | Admin cookie | Aggregate dashboard data |

---

## Frontend Routes

| Path | Auth | Notes |
|---|---|---|
| `/` | None | Home + upcoming matches |
| `/matches` | None | Full listing |
| `/matches/[slug]` | None | Detail + buy form |
| `/purchase/success` | None | Post-payment page |
| `/scanner` | gatekeeper / admin / super-admin | Redirects to `/admin/login` if not authed |
| `/dashboard` | admin / super-admin | Redirects to scanner if gatekeeper |

---

## Testing

```bash
pnpm test:int          # vitest unit + integration (37 tests, all pass)
```

Tests live in `tests/unit/` and `tests/int/`. Playwright e2e in `tests/e2e/` (excluded from vitest).

---

## Deployment

```bash
pnpm build             # production build
```

`vercel.json` is configured. Set all env vars from `.env.example` in Vercel dashboard before deploying. Register Stripe webhook to `https://<domain>/api/webhooks/stripe` for event `checkout.session.completed`.
