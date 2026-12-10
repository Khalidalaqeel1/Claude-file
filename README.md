# BUYORA

Bilingual (Arabic RTL, English LTR) site, registration flows, and internal dashboard for BUYORA, a Riyadh group purchasing organization. Categories: coffee beans, cups, milk and dairy, sweets and bakery.

Next.js 16, TypeScript, Tailwind CSS 4, Framer Motion, Lucide, Supabase.

## Run locally

```powershell
npm install
npm run dev -- -p 3240
```

No Supabase project is needed for development. Submissions are stored in `.local-data/`. `/admin` opens with any email and the `LOCAL_ADMIN_PASSWORD` in `.env.local`. Both are disabled in production builds.

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Types |
| `npm test` | Validation, calculator, CSV, demand aggregation, content parity |
| `npm run test:db` | Applies the migration to an in-process Postgres and tests the access rules |
| `npm run build` | Production build |

## Deploy

### 1. Supabase

1. Create a project. Choose the region after checking Saudi data-protection (PDPL) requirements for where personal data may be stored.
2. SQL Editor: run `supabase/migrations/0001_init.sql` once. It creates the tables, row level security, and two private buckets (`invoices`, `catalogues`).
3. Authentication → Sign In / Providers: **turn off new user sign-ups**. Keep email sign-in on.
4. Authentication → Users → Add user: create each staff member with a strong password.
5. Grant each of them access (an account without this row sees nothing):

   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'person@your-domain';
   ```

   To revoke access, delete that row.

### 2. Vercel

Push this folder to a private Git repository, import it in Vercel, and set these variables (Production, and Preview against a *separate* Supabase project):

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Final origin, no trailing slash |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable (or legacy anon) key |
| `SUPABASE_SECRET_KEY` | Secret (or legacy service_role) key. Mark as sensitive. |
| `FORM_SECRET` | 32+ random characters |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional. Shown only when set. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Optional Cloudflare Turnstile. Recommended at launch. |

Never set `LOCAL_ADMIN_PASSWORD` on Vercel. Redeploy after changing any `NEXT_PUBLIC_` value.

### 3. Verify on the live URL

- Register a test café with an invoice, then find it in `/admin`, download the file, and erase the record.
- In Supabase, confirm both buckets show as private.
- Open `/admin/export/cafes` signed out. It must return 401.

## How it is protected

- **Public visitors** have no database or storage access. Forms go through `/api/*`, which checks origin, size, rate limit, honeypot, signed timing token, optional Turnstile, and file bytes, then validates with the shared Zod schema (`src/lib/schemas.ts`).
- **Rate limits**: 12 submissions per hour per form and 8 sign-in attempts per 15 minutes, per address, stored as a salted hash.
- **Staff** read and write with their own session, so row level security applies. Every page, action, and route also calls `requireAdmin()` or `currentAdmin()`.
- **Files** are private, randomly named, limited to 5 files and 4 MB in total (under Vercel's request limit), and downloaded through 60-second links.
- **The secret key** is used only for form intake and sign-in rate limiting, server side.

## Estimated versus confirmed

Requirements come from registrations and are always estimates (hatched). Orders are entered by staff after confirmation (solid). `src/lib/metrics.ts` never adds the two together, and never adds different units together.

## Where things are

| Path | Contents |
| --- | --- |
| `src/content/en.ts`, `ar.ts` | All public text |
| `src/app/[locale]` | Public pages |
| `src/app/admin` | Dashboard, CRM, exports |
| `src/app/api` | Form endpoints |
| `src/lib/server` | Auth, storage, request protection (server only) |
| `supabase/migrations` | Schema and access rules |

To add a product category, update `PRODUCTS` and `PRODUCT_UNITS` in `src/lib/schemas.ts`, the labels in both content files and `src/lib/admin/i18n.ts`, the café form defaults, the CSV columns in the export route, and the SQL check constraints (new migration).

## Before launch

- Have the privacy notice reviewed by Saudi counsel, and add the registered entity details it needs.
- Set the contact email.
- Enable Turnstile and consider MFA for staff accounts.
- Decide a retention period for invoices and inactive leads.
