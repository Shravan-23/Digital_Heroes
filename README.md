# Digital Heroes Print — Web-to-Print Platform (PRD Level 2)

Transactional web-to-print for six divisions: labels & stickers, race & event numbers, MTB boards, stamps, trophies, and laser-cut work.

## Live demo

After Vercel deploy, set this to your public URL:

`NEXT_PUBLIC_APP_URL=https://your-app.vercel.app`

## Quick start

```bash
npm install
npm run db:seed
npm run dev
```

### Demo credentials

| Role     | Email                          | Password            |
|----------|--------------------------------|---------------------|
| Customer | `customer@digitalheroes.print` | `CustomerDemo2026!` |
| Admin    | `admin@digitalheroes.print`    | `AdminHeroes2026!`  |

## Stack

- **Frontend:** Next.js 15, React 19, Tailwind CSS 4
- **Backend:** Next.js Route Handlers
- **Auth + DB + Storage:** Supabase (Auth, Postgres, Storage)
- **Payments:** Stripe Checkout (test mode) with demo fallback
- **Print engine:** `pdf-lib` server-side PDF + CSV merge
- **Email:** Outbox + optional Resend (`RESEND_API_KEY`)

## Environment

Copy `.env.example` → `.env.local` (never commit secrets):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...   # optional for local
RESEND_API_KEY=                   # optional
```

### Supabase setup

1. Run `supabase/schema.sql`
2. Run `supabase/grants.sql`
3. Run `supabase/email-outbox.sql` (recommended)
4. `npm run db:seed`

## Features

- Parameter-driven catalogue (6 divisions)
- Instant pricing + volume discounts + VAT
- Print-area designer + upload path
- Versioned proofs + approval gate
- Server-side print PDF / CSV variable-data merge
- Saved designs + one-click reorder
- Customer dashboard + invoices
- Admin production pipeline, downloads, users, reports
- Stripe Checkout + Xero-ready order payload
- Email notifications (order / proof / completion)

## Deploy (assignment)

1. New Vercel project (new account)
2. New Supabase project (already done)
3. Set env vars in Vercel
4. Deploy — public URL is the handoff link

See `DECISIONS.md` for ambiguity resolutions.
