# Implementation Plan: Justin A Jose Portfolio

Source: [docs/PRD.md](./PRD.md). Phases follow the PRD milestones (M1 to M7). After each phase I stop, report what changed and what to check, and wait for approval.

## Current state (checked)

- Repo: fresh `create-next-app` scaffold (Next.js 16.2.4, React 19.2, Tailwind v4, TypeScript). Public GitHub repo `justinGabster/justin_kiro_website`.
- Supabase project: `justin_kiro_website` (ref `rjucfqbhytffxuvbrbeh`, region eu-west-1, status healthy). `public` schema is empty, no storage buckets. `.env.local` already has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for this project.
- Organization plan: **Free**. This affects backups and session timeouts (see "Free plan constraints").
- Supabase CLI: not installed globally; available through `npx supabase`.

## Stack decisions (changes from PRD Section 10)

PRD Section 10 marks the stack as adjustable. Using Supabase for everything removes Prisma and NextAuth.

| Concern | PRD suggestion | Plan | Reason |
|---|---|---|---|
| Database | Postgres via Prisma | Supabase Postgres, SQL migrations in `supabase/migrations/`, generated TS types | One vendor; Row Level Security (RLS) enforces admin-only writes in the database as a second layer |
| Auth and sessions | NextAuth | Supabase Auth with `@supabase/ssr` (cookie sessions) | Hashes passwords with bcrypt, has built-in auth rate limits, supports TOTP 2FA on the free plan |
| Images | S3 or Supabase | Supabase Storage, public bucket `entry-images` | Public read for the home page; writes limited to admin by storage policies |
| Image processing | not specified | `sharp` on the server (already a Next.js dependency) | PRD F5 requires server-side resize and compression |
| Hosting | Vercel | Vercel (pending your answer to Open Question 4) | Matches PRD |

### Data model mapping (PRD Section 6)

- **User** becomes `auth.users` (managed by Supabase; holds the bcrypt password hash) plus `public.profiles` (`id` = auth user id, `email`, `name`, `role` enum `user|admin` default `user`, `created_at`). A trigger creates the profile on sign-up and always sets `role = 'user'`. Users cannot update `role` (column privileges plus RLS).
- **Entry** becomes `public.entries` exactly as specified, plus one extra column, `image_path` (the storage object key), so delete and replace can remove the old file reliably.
- **SiteSetting** becomes `public.site_settings` (`key` PK, `value`, `updated_at`), seeded with `owner_name = "Justin A Jose"` and `short_description = "3rd Year PUP-Manila Student Specializing in AI and ML"`.
- **AuditLog** becomes `public.audit_log` as specified. Rows are written by the server only; only the admin can read them.
- An `is_admin()` SQL helper (security definer, in a non-exposed schema) backs the RLS policies.

### Free plan constraints and workarounds

| PRD requirement | Free plan limitation | Workaround |
|---|---|---|
| F4: admin session expires after 30 min inactivity | Supabase "Inactivity timeout" is Pro only | `proxy.ts` (Next 16's replacement for `middleware.ts`) keeps an HTTP-only last-activity cookie for admin sessions and signs out after 30 minutes idle |
| F6 / Section 9: daily database backup | Supabase daily backups are Pro only; backups never include Storage files | Scheduled `supabase db dump` plus a copy of the storage bucket, stored privately. The repo is public, so dumps must not go to public CI artifacts. Destination is decided in Phase 6 |

### Upload size issue

PRD F5 allows 5 MB photos. Vercel functions reject request bodies over 4.5 MB, and Server Actions default to 1 MB. Plan: the browser uploads the original file straight to a private `uploads-staging` bucket using a short-lived signed upload URL that only the admin can get. The server then downloads it, checks the real file type, resizes and compresses it with `sharp` to WebP, writes the result to `entry-images`, and deletes the staged original. Resizing still happens on the server.

### Fresh data on the home page (F5: at most 5 s stale)

Home page data functions are cached and tagged (`entries`, `settings`). Every dashboard write calls `updateTag` (Server Actions) or `revalidateTag` (API route handlers), so the next page load shows the change.

## Phases

Each phase lists the work, what I need from you, and what you should check before approving.

### Phase 1: Foundation (M1)

Work:
1. Set up Supabase CLI via `npx supabase`, run `supabase init`, link to `rjucfqbhytffxuvbrbeh`.
2. Install `@supabase/supabase-js`, `@supabase/ssr`, `zod`.
3. Apply migrations to the hosted project: enums, `profiles`, `entries` (index on `section, sort_order, created_at`), `site_settings` (seeded), `audit_log`, `is_admin()`, sign-up trigger, RLS policies, storage buckets and storage policies.
4. Run the Supabase security and performance advisors and fix findings.
5. Sync migrations locally (`supabase migration fetch`), generate `lib/database.types.ts`.
6. Add Supabase client helpers (browser, server, service-role for server-only code), `.env.example`, and env validation.
7. Replace the scaffold page with a placeholder that reads `owner_name` and `short_description` from the database (proves the connection).
8. Deployment: prepare for Vercel (function region near eu-west-1 to cut DB latency).

You will need to: run `npx supabase login` once (opens a browser), and connect the GitHub repo in Vercel and paste env vars there. I will give exact steps.

Check: `npm run build` passes; placeholder page shows your name and description from the database; tables and RLS visible in the Supabase dashboard; Vercel preview URL loads.

### Phase 2: Design system (M2)

Work:
1. Color tokens from PRD Section 8 as CSS variables and Tailwind v4 theme tokens; Inter via `next/font`.
2. Liquid Glass components: `GlassCard`, `Button` (primary, ghost, danger), `Input`, `Textarea`, `FileInput`, `NavBar`, `Toast`, `ConfirmDialog`, `EmptyState`.
3. Animated background with 3 or 4 blurred violet orbs; `prefers-reduced-motion` stops motion; solid dark-violet fallback when `backdrop-filter` is unsupported; `--violet-400` focus rings.
4. Contrast check of text on glass (4.5:1 minimum) over the darkest and lightest background areas.
5. A temporary `/styleguide` page showing every component and state.

Check: open `/styleguide` on desktop and phone width, judge the look, try keyboard tabbing, and confirm or adjust the violet shades (Open Question 5). PRD exit criterion: you approve the style guide.

### Phase 3: Authentication (M3)

Work:
1. `/register`, `/login`, `/account` pages and `POST /api/auth/register|login|logout`.
2. Validation with `zod`: valid unique email, password strength rules; generic "Invalid email or password" on failure.
3. Rate limiting: Supabase Auth's built-in limits plus an app-level limit on login and register per IP and email.
4. Admin seed script `npm run seed:admin` using `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD` from `.env.local` and the server-only secret key. Creates your account and sets `role = admin`.
5. Route protection in `proxy.ts` and again in every admin page, Server Action, and write API: anonymous users redirect to `/login`, non-admins get 403.
6. 30-minute admin inactivity timeout.
7. Admin 2FA is out of scope for v1, per Justin's decision.
8. Login events written to `audit_log`.

You will need to: add `SUPABASE_SECRET_KEY`, `ADMIN_EMAIL`, and `ADMIN_INITIAL_PASSWORD` to `.env.local` yourself (I will not handle the secret values), then run the seed script.

Check: register a test user, confirm it cannot open `/admin` (403); log out and confirm `/admin` redirects to login; log in as admin; wrong password shows the generic error; repeated failed logins get rate limited.

### Phase 4: Admin dashboard (M4)

Work:
1. `/admin` overview (entry counts, recent audit log), `/admin/projects`, `/admin/events`, `/admin/certifications`, `/admin/settings`.
2. Create, edit (caption, replace photo, order), and delete with confirmation, for all three sections.
3. Upload flow from "Upload size issue": type check (JPG, PNG, WebP by file signature, not just extension), 5 MB max, `sharp` resize and WebP compression.
4. Caption 1 to 280 characters, validated on the client and the server.
5. Success and error toasts after every action.
6. `PUT /api/settings` and `POST|PUT|DELETE /api/entries` route handlers per PRD Section 7, with an Origin check for CSRF. Dashboard forms use Server Actions (built-in CSRF protection) and share the same server code.
7. Deleting or replacing an image removes the old file from storage. Every write is logged in `audit_log`.

Check: add an entry in under 2 minutes; edit caption, photo, and order; delete one and confirm its file is gone from the Storage bucket; try a 6 MB file and a renamed `.txt` file and see them rejected; edit the short description.

### Phase 5: Public home page (M5)

Work:
1. Header: `<h1>` name, description directly below, both from the database, visible without scrolling at 360 px and 1440 px.
2. Sections in order Projects, Events, Certifications with anchors `#projects`, `#events`, `#certifications` and a minimal nav.
3. Glass cards (photo on top, caption below), sorted by `sort_order` then newest first; grid of 1, 2, and 3 columns.
4. Friendly empty state per section.
5. `next/image` with lazy loading below the fold and alt text from the caption.
6. `GET /api/entries?section=` and `GET /api/settings` public endpoints.
7. Custom `/404` page.

Check: home page at phone, tablet, and desktop widths; change something in the dashboard and reload the home page to see it; empty a section to see the empty state; anchor links scroll correctly.

### Phase 6: Polish and hardening (M6)

Work:
1. Motion: card hover lift and glow, fade-in on scroll, all disabled under reduced motion.
2. Accessibility pass to reach Lighthouse Accessibility 90 or higher.
3. Performance: LCP under 2.5 s on mobile, limited blur layers, image sizes tuned.
4. SEO: title, meta description, Open Graph image generated from name and description.
5. Security review: security headers (CSP, HSTS), recheck every write path for server-side admin checks, Supabase advisors rerun, remove `/styleguide`.
6. Backup routine (see "Free plan constraints"), with a tested restore.

You will need to: pick a private backup destination (for example a private GitHub repo or a scheduled task on your PC). I will present options.

Check: Lighthouse report numbers; a restore test from the backup.

### Phase 7: Launch (M7)

Work:
1. Production env vars in Vercel, Supabase Auth site URL and redirect URLs set to the real domain.
2. Custom domain, if you have one (Open Question 4).
3. Final QA checklist covering every acceptance criterion in PRD Section 5.

You will need to: enter your real content through the dashboard, set up the domain DNS, and sign off.

Check: the live site passes the QA checklist.

## Open questions (PRD Section 12) and my defaults

I will use these defaults unless you say otherwise.

| # | Question | Default |
|---|---|---|
| 1 | Purpose of visitor accounts | Login and an account page only, nothing else in v1 |
| 2 | Admin 2FA | No 2FA in v1 (decided by Justin) |
| 3 | Links per entry | None; photo and caption only |
| 4 | Stack, domain, hosting | Supabase stack above, Vercel hosting, domain decided at Phase 7 |
| 5 | Violet shades | PRD defaults; you confirm in Phase 2 |
