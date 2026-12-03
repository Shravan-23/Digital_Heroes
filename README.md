# Digital Heroes Print — Web-to-Print Platform (PRD Level 2)

Transactional web-to-print for a multi-division print house: labels & stickers, race & event numbers, MTB boards, stamps, trophies, and laser-cut work.

Customers configure → design / upload → proof → pay → track → reorder.  
Staff run every job from quote to completed in one admin pipeline.

## Live demo (assignment handoff)

Live production URL:

`https://digital-heroes-iota-red.vercel.app`

**Required on Vercel** (must match production — do **not** leave as localhost):

`NEXT_PUBLIC_APP_URL=https://digital-heroes-iota-red.vercel.app`

Ambiguity decisions are documented in [`DECISIONS.md`](./DECISIONS.md).

---

## Demo credentials

Pre-verified seed accounts (can sign in immediately):

| Role     | Email                          | Password            | Entry point   |
|----------|--------------------------------|---------------------|---------------|
| Customer | `customer@digitalheroes.print` | `CustomerDemo2026!` | `/login`      |
| Admin    | `admin@digitalheroes.print`    | `AdminHeroes2026!`  | `/admin`      |

**HR auth (Supabase only):** register → Supabase confirmation email → verify → sign in. Login is blocked until the email is verified. Share the Supabase project with HR (Authentication → Confirm email on, Users, URL config with `/auth/callback`).

**Design gate:** visitors can browse; opening a product designer (`/products/…`) requires sign-in.

Stripe test card (Checkout): `4242 4242 4242 4242` · any future expiry · any CVC · any postal code.

---

## Quick start (local)

```bash
npm install
# run SQL in Supabase SQL editor (order below)
npm run db:seed
npm run dev
```

App: [http://localhost:3000](http://localhost:3000)

Useful scripts:

| Script | Purpose |
|--------|---------|
| `npm run dev` | Local Next.js server |
| `npm run build` | Production build check |
| `npm run db:seed` | Seed divisions / products into Supabase |
| `npm run audit` | Smoke-test critical API flows |

---

## Stack

| Layer | Choice |
|-------|--------|
| Frontend | Next.js 15 (App Router), React 19, Tailwind CSS 4 |
| Backend | Next.js Route Handlers (`src/app/api/*`) |
| Auth / DB / Storage | Supabase (Auth, Postgres, Storage) |
| Payments | Stripe Checkout (**test mode**) |
| Print engine | Server-side `pdf-lib` + PNG (`pngjs`) + CSV merge |
| Email | `email_outbox` table + optional Resend |
| Accounting | Xero-ready `accounting_payload` on paid orders |

---

## Environment

Copy `.env.example` → `.env.local`. **Never commit secrets.**

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

NEXT_PUBLIC_APP_URL=http://localhost:3000

STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...   # optional locally; return URL confirm works without webhook

RESEND_API_KEY=                   # optional — set for real inbox delivery (https://resend.com)
EMAIL_FROM=Digital Heroes Print <onboarding@resend.dev>
```

**Real inbox emails:** create a free [Resend](https://resend.com) API key, set `RESEND_API_KEY` locally and on Vercel, restart/redeploy. With the default `onboarding@resend.dev` sender you can only deliver to the email you used to sign up on Resend until you verify your own domain. Demo addresses like `customer@digitalheroes.print` are not real inboxes — register/test with your personal email to see messages arrive.

### Supabase SQL (run in order)

1. `supabase/schema.sql` — core tables, RLS
2. `supabase/grants.sql` — role grants
3. `supabase/email-outbox.sql` — notification outbox (recommended)
4. `supabase/app-ready.sql` — if present / needed for storage buckets & policies
5. `npm run db:seed` — catalogue seed

Promote admin after Auth user exists (if needed):

```sql
update profiles set role = 'admin' where email = 'admin@digitalheroes.print';
```

---

## Features (maps to PRD)

### Catalogue & pricing (§4–5)
- Six divisions, parameter-driven products (size / material / orientation / qty — not one SKU per size)
- Instant price calculator with volume discounts + VAT-inclusive totals
- Stripe Checkout; order + payment captured against the customer account
- Xero-ready order payload stored on payment

### Designer & proofs (§6–8)
- In-browser designer locked to print areas (move / resize / rotate)
- Upload path: PDF, SVG, AI, PNG
- Real-time proof preview
- Versioned proofs (v1, v2…), change requests, approval logs
- **Approval gate** — production files unlock only after approve

### Print engine (§7)
- Server-side high-res PDF / PNG with bleed rules
- CSV variable-data merge (race / bulk jobs)
- Per-placeholder shrink-to-fit / tracking / min–max font
- Naming: `OrderID_ProductType_Date_Output`
- Admin-only download; customers never see production binaries

### Customer dashboard (§9–10)
- Profile / settings
- Order history + status
- Saved designs + one-click reorder
- Active proofs + version state
- Downloadable invoices / receipts

### Admin production (§11)
- Pipeline: Quote → Order → Artwork → Proof → Production → Completed
- Search / filter by status, customer, date, product
- Ready-for-production indicators + file download
- Users, products/templates view, reports / analytics
- Archive of completed jobs

### Technical / scalability (§13–14)
- Mobile-responsive UI, JWT session auth
- Email notifications (order / proof / completion) via outbox
- New divisions via catalogue + re-seed (documented in `DECISIONS.md`)
- API-shaped backend ready for a future mobile client
- Accounting path ready for full Xero later

---

## Key routes

| Area | Path |
|------|------|
| Home / divisions | `/` |
| Gallery | `/gallery` |
| Product configure / designer (requires sign-in) | `/products/[slug]` |
| Login / register | `/login`, `/register` |
| Customer dashboard | `/dashboard` |
| Orders / proofs / designs / settings | `/dashboard/orders`, `/dashboard/proofs`, `/dashboard/designs`, `/dashboard/settings` |
| Admin home | `/admin` |
| Admin jobs / users / reports / archive | `/admin/orders`, `/admin/users`, `/admin/reports`, `/admin/archive` |

---

## Deploy (mandatory for submission)

PRD §15 requires a **public URL**.

**Production URL:** `https://digital-heroes-iota-red.vercel.app`

1. Push `main` to GitHub so Vercel rebuilds.
2. Vercel → Environment Variables (Production):

| Key | Value |
|-----|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | your Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | service role |
| `NEXT_PUBLIC_APP_URL` | `https://digital-heroes-iota-red.vercel.app` |
| `STRIPE_SECRET_KEY` | `sk_test_…` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_test_…` |
| `RESEND_API_KEY` | optional (order emails / Resend-capable inboxes) |

3. **Supabase → Authentication → URL configuration**
   - Site URL: `https://digital-heroes-iota-red.vercel.app`
   - Redirect URLs (add all):
     - `https://digital-heroes-iota-red.vercel.app/**`
     - `https://digital-heroes-iota-red.vercel.app/auth/callback`
     - `http://localhost:3000/**`
     - `http://localhost:3000/auth/callback`
   - Enable **Confirm email**

4. Redeploy on Vercel after env / Supabase changes.

### Live auth + design flow (HR)

1. Browse home/gallery/pricing (public)
2. Open a product to design → redirected to **Sign in** if not logged in
3. Register → verify via Supabase email link → **Sign in**
4. Design → Pay with Stripe test card `4242…`
5. Or use demo accounts (already verified) from the table above

---

## Reviewer test checklist (PRD §16)

- [ ] Signup / login (customer + admin) + email verify for new accounts
- [ ] Cannot open designer until signed in
- [ ] Product configuration & live pricing
- [ ] Volume-discount calculation (e.g. qty ≥ 100)
- [ ] Designer print-area constraints
- [ ] Proof versioning, change request, approval gate
- [ ] Print-file + CSV merge after approve
- [ ] One-click reorder
- [ ] Admin pipeline + production file download
- [ ] Responsive on mobile & desktop
- [ ] Stripe test Checkout with `4242…`

---

## Project layout (high level)

```
src/app/(shop)/     # storefront + customer dashboard
src/app/admin/      # production console
src/app/api/        # auth, orders, proofs, stripe, invoices, admin
src/components/     # UI, designer, nav
src/lib/            # pricing, print-engine, email, catalogue, auth
supabase/           # schema, grants, seed, outbox
public/gallery/     # local sample artwork
```
