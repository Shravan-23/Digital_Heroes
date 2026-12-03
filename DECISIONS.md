# Ambiguity decisions (PRD Level 2)

## Data layer

- **Supabase Auth + Postgres + Storage** are the system of record for users, orders, proofs, invoices, print files and email outbox.
- Product catalogue constants in `src/lib/catalogue.ts` are seeded into Supabase (`npm run db:seed`) so the DB stays the backend of record while the UI can still resolve templates instantly.
- Server routes use the **service role** after verifying the user session, keeping RLS policies for direct client access and admin tooling.

## Payments

- Checkout **redirects to Stripe Checkout in TEST mode** (`sk_test_…` keys).
- No real money is charged. Reviewers use card `4242 4242 4242 4242`.
- On return from Stripe, `/api/orders/[id]/confirm-payment` marks the order paid (works without a webhook locally).
- One-click reorder creates a paid repeat job from saved artwork (skips a second Stripe redirect so reorder stays truly one-click). Fresh designs always go through Stripe Checkout.

## Email

- Every notification is written to `email_outbox` (and/or logged).
- When `RESEND_API_KEY` is present, messages are sent via Resend.
- Without Resend, status is `logged` — still auditable in Supabase for reviewers.
- Templates cover order placed, proof ready / changes / approved, and order completed.

## Designer

- Print-area constraints are enforced on drag, resize and rotate.
- Upload accepts PDF / SVG / AI / PNG.
- PNG/SVG place artwork on the canvas; PDF/AI are stored as `uploadedArtwork` and included in production output after proof approval, with an on-canvas upload marker.

## Print files

- Generated server-side with `pdf-lib` + real PNG raster (`pngjs`) only after proof approval.
- PDF page size uses the **ordered** size option (not the first catalogue size).
- Naming: `OrderID_ProductType_Date_Output`.
- Stored in Supabase Storage (`print-files`) with a local mirror for download reliability.
- Admin-only download; customers never receive production binaries.

## Roles

- Visitor / customer / admin as specified in the PRD, enforced in API routes + `profile.role`.
- Customers manage profile settings (name, company, phone); email stays the auth identifier (lowercase).
- **Design gate:** visitors may browse the catalogue, gallery and instant price calculator. Opening `/products/[slug]` (the print designer) requires sign-in or registration. Middleware + the product page redirect unauthenticated users to `/login?next=…`; design/checkout APIs reject anonymous requests. Flow: **verify email → sign in → design → pay**.
- **Supabase email verification (HR):** `auth.signUp` sends the confirmation email. User must verify, then sign in (`email_confirmed_at` enforced on login). Callbacks: `/auth/callback`, `/auth/confirm`; `AuthHashRecovery` for hash redirects. Demo accounts are pre-confirmed via seed. Dashboard: **Confirm email** on; Site URL + Redirect URLs include `/auth/callback` (local + live).

## Scalability (§14)

- **New divisions / templates:** add a row to `DIVISIONS` / `PRODUCTS` in `src/lib/catalogue.ts` and re-run `npm run db:seed`. No SKU explosion — size/material/orientation stay parameter-driven.
- **Corporate / multi-account path:** `profiles.company` is already captured; orders are keyed by `user_id`. A future `organizations` table can own users and share saved designs without rewriting the order/proof/print pipeline.
- **Mobile-app ready:** business logic lives in `src/lib/*` and Route Handlers under `src/app/api/*`, so a React Native / Expo client can reuse the same JWT session + JSON APIs without depending on RSC pages.
- **Full Xero later:** every paid order already stores `accounting_payload` (Xero-ready shape via `toAccountingPayload`). Switching on the Xero API is a connector over that payload, not a schema rewrite.

## Archive

- Completed jobs remain queryable forever under **Admin → Archive** (status = `completed`) for repeat and event retrieval. No destructive delete of production records.
