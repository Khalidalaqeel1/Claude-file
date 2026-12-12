# BUYORA

Arabic-first (RTL, with English LTR) B2B procurement and lead management for food businesses in Riyadh: restaurants, cafés and food production facilities. Categories: milk and dairy, eggs, poultry.

Next.js 16, TypeScript, Tailwind CSS 4, Framer Motion, Lucide, Supabase.

## Run locally

```powershell
npm install
npm run dev -- -p 3240
```

No Supabase project is needed for development: data goes to `.local-data/`. `/admin` opens with any email and the `LOCAL_ADMIN_PASSWORD` (12+ characters) in `.env.local`. Both are disabled in production builds.

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Types |
| `npm test` | Lead validation, WhatsApp reply flow, replenishment dates (Asia/Riyadh), customer matching, funnel, CSV, Arabic/English parity |
| `npm run test:db` | Applies the migrations to an in-process Postgres and tests the access rules |
| `npm run build` | Production build |

## How a lead arrives

| Channel | Path | Event recorded |
| --- | --- | --- |
| WhatsApp button on the site | Opens `wa.me` with a ready message (product or sector specific). On a computer, a dialog offers WhatsApp Web or a QR code. | `whatsapp_click` (page, product, sector, campaign) |
| WhatsApp conversation | `/api/whatsapp/webhook`: automated questions (activity → products → monthly quantity/spend → city if unknown), with "talk to a person" at every step | `whatsapp_inbound` |
| Website form | `/[locale]/request`, keeps `?product=` / `?sector=` from the page the visitor came from | `website_submission` |
| Confirmed order | Entered by staff on the customer's profile | `order_confirmed` |

A click is not a conversation: WhatsApp does not tell us who clicked, so campaign attribution for WhatsApp is counted on clicks. Unfinished conversations stay visible to staff.

Without `NEXT_PUBLIC_WHATSAPP_NUMBER`, the buttons use the BUYORA business number set in `src/lib/wa.ts`.

## Deploy

### 1. Supabase

1. Create a project (check PDPL requirements for the region).
2. SQL Editor: run `supabase/migrations/0001_init.sql`, then `0002_procurement.sql`.
3. Authentication: turn off new user sign-ups; add each staff member; grant access:

   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'person@your-domain';
   ```

### 2. Hosting variables

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Final origin, no trailing slash |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | From the Supabase project |
| `FORM_SECRET` | 32+ random characters |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Business number, digits with country code (9665…). Rebuild after changing. |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` | WhatsApp Cloud API, for the automated reply |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Optional Cloudflare Turnstile |

In Meta's app settings, set the webhook to `https://<site>/api/whatsapp/webhook` with the same verify token, and subscribe to `messages`. `/admin/settings` shows which values are set.

## Admin

Overview (every number opens its list) · Customers & requests (search by name or any mobile format, filters, shared-phone review: merge or keep separate) · Confirmed orders · Replenishment (overdue / due today / upcoming, Asia/Riyadh) · Settings.

Customer estimates (spend band, quantity notes) are always labelled estimates and never added to confirmed totals. Marking an order delivered updates replenishment for each item; the next date is an estimate from the interval unless staff set a date.

## Content still to confirm

- Product pack sizes: add confirmed formats to `formats` in `src/content/{ar,en}.ts`. Until then product pages say sizes are confirmed in the conversation.
- Product photos: put `dairy`, `eggs`, `poultry` (`.webp`, `.jpg` or `.png`) in `public/images/products/`; they replace the drawings automatically.
- Delivery coverage is stated as Riyadh.

## Where things are

| Path | Contents |
| --- | --- |
| `src/content/en.ts`, `ar.ts` | All public text |
| `src/app/[locale]` | Public pages |
| `src/app/admin` | Admin |
| `src/app/api` | Form, click events, WhatsApp webhook |
| `src/lib/wa-flow.ts` | The automated WhatsApp conversation (pure, tested) |
| `src/lib/metrics.ts` | Replenishment dates, customer matching, funnel |
| `src/lib/server` | Auth, storage, request protection (server only) |
| `supabase/migrations` | Schema and access rules |
