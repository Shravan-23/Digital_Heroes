# Deploy to Vercel (assignment handoff)

You already have Supabase + Stripe wired. This is the last mandatory step: a **public URL**.

## 1. Log in to a NEW Vercel account

In this project folder:

```bash
npx vercel login
```

Complete the browser login (use a fresh Vercel account if the brief requires it).

## 2. Link & deploy

```bash
npx vercel --yes
```

Then production:

```bash
npx vercel --prod --yes
```

## 3. Add environment variables in Vercel

Project → Settings → Environment Variables:

| Name | Value |
|------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | from `.env.local` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from `.env.local` |
| `SUPABASE_SERVICE_ROLE_KEY` | from `.env.local` |
| `NEXT_PUBLIC_APP_URL` | your `https://….vercel.app` URL |
| `STRIPE_SECRET_KEY` | from `.env.local` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | from `.env.local` |
| `NEXT_PUBLIC_DEMO_MODE` | `false` |

Redeploy after saving env vars.

## 4. Optional but recommended SQL

In Supabase SQL Editor, run `supabase/email-outbox.sql` so email notifications are stored in the DB.

## 5. Stripe webhook (optional for test)

Stripe Dashboard → Developers → Webhooks → add:

`https://YOUR-APP.vercel.app/api/stripe/webhook`

Event: `checkout.session.completed`  
Paste signing secret into `STRIPE_WEBHOOK_SECRET` on Vercel.

## 6. What to submit

- Public URL
- Customer: `customer@digitalheroes.print` / `CustomerDemo2026!`
- Admin: `admin@digitalheroes.print` / `AdminHeroes2026!`
- Source code (this repo)
- Note that Supabase + Stripe test keys are configured
