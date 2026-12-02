# Ambiguity decisions (PRD Level 2)

## Data layer

- **Supabase Auth + Postgres + Storage** are the system of record for users, orders, proofs, invoices, print files and email outbox.
- Product catalogue constants in `src/lib/catalogue.ts` are seeded into Supabase (`npm run db:seed`) so the DB stays the backend of record while the UI can still resolve templates instantly.
- Server routes use the **service role** after verifying the user session, keeping RLS policies for direct client access and admin tooling.

## Payments

- **Stripe Checkout (test mode)** is preferred when `STRIPE_SECRET_KEY` is set.
- If Stripe is unavailable, checkout falls back to a **demo paid** capture so proof → unlock → print-file can still be reviewed end-to-end.
- Webhook at `/api/stripe/webhook` marks orders paid (`checkout.session.completed`).

## Email

- Every notification is written to `email_outbox` (and/or logged).
- When `RESEND_API_KEY` is present, messages are sent via Resend.
- Without Resend, status is `logged` — still auditable in Supabase for reviewers.

## Designer

- Print-area constraints are enforced on drag/resize.
- Upload accepts PDF / SVG / AI / PNG.

## Print files

- Generated server-side with `pdf-lib` only after proof approval.
- Naming: `OrderID_ProductType_Date_Output`.
- Stored in Supabase Storage (`print-files`) with a local mirror for download reliability.
- Admin-only download; customers never receive production binaries.

## Roles

- Visitor / customer / admin as specified in the PRD, enforced in API routes + profile.role.
