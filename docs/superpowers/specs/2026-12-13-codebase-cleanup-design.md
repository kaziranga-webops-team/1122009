# Codebase cleanup — design

Status: approved 13 Dec 2026. First of three jobs (cleanup → data to Supabase → role dashboards).

## Why

The codebase carries libraries, components, scripts and data paths nobody uses any more. They slow installs and builds, confuse anyone reading the code (including agents), and make the coming Firebase → Supabase move bigger than it needs to be. The goal is a codebase where everything present is used, and the docs describe what is really there.

## Goals

- Remove every dependency with no import, and every library that duplicates another.
- Remove dead files, folders and one-off scripts.
- Remove the Google Sheets fallback for public content (Supabase is already the source).
- Drop papaparse: the house allocation sheet is read only through its private Apps Script endpoint (JSON). Publishing a sheet of student emails as a public CSV was a privacy risk anyway.
- Real sign-in no longer imports a demo-data file.
- readme.md and AGENTS.md describe the stack as it is.

## Non-goals

- No visual or behaviour change for members or organisers.
- No Firebase → Supabase work (job 2): demo mode, meme-wall likes (old `kaziranga-now` database) and Firestore stay.
- The community heads' Google Sheet stays until the dashboards replace it (job 3).
- The house allocation sheet stays (official membership source); only its CSV mode goes.
- `react-icons` stays (brand icons Lucide lacks). Cloudinary stays.

## Anti-goals

- Anything that breaks a public page, sign-in, registration or an existing link (old URLs must still redirect).

## Approaches

1. **One cleanup branch, one commit per kind of change, typecheck + build after each (chosen).** Easy to review and to revert one piece.
2. Fold the cleanup into the Supabase move. Rejected: the user wants it first, and a smaller codebase makes the move easier.
3. Rely only on an automated dead-code tool. Rejected as the sole method; used once (`npx knip`, nothing added to package.json) as a cross-check of the hand audit.

## What is removed

1. Unused packages: recharts, sonner, cmdk, date-fns, gsap, three, ogl, vaul, embla-carousel-react, input-otp, next-themes, react-day-picker, react-resizable-panels, react-hook-form, @hookform/resolvers, xlsx, every unused @radix-ui package, @types/three.
2. The dead Radix toast/tooltip layer (`components/ui/toast.tsx`, `toaster.tsx`, `tooltip.tsx`, `hooks/use-toast.ts`, their mounts in `app/providers.tsx`) with @radix-ui/react-toast, @radix-ui/react-tooltip and class-variance-authority.
3. @tanstack/react-query: its two users (`components/leaderboard/useLeaderboard.ts`, `hooks/useData.ts` via `components/home/Story.tsx`) move to the existing `lib/feeds.ts` pattern; the provider goes.
4. Dead code: `components/Navbar.tsx`, `components/home/EventDial.tsx`, `components/kz/Scene.tsx`, `components/ui/card.tsx`, `registry/`, unused animated icons and the barrel `components/icons/animated/index.ts`, empty `app/(portal)/`.
5. Redirect-only pages (`app/my-registrations`, `app/notifications`, `app/profile`, `app/super-admin/archived-users`, `app/super-admin/tenures`, `app/admin/page.tsx`, `app/super-admin/page.tsx`, `app/admin/content/page.tsx`) become `redirects()` in `next.config.mjs` — only where the redirect is unconditional; any that depend on the signed-in role stay as pages.
6. Sheets fallback: `lib/sheets.ts` and its branch in `lib/content.ts`, `CONTENT_SOURCE` and `SHEET_*_URL` env entries (not `SHEET_ALLOCATIONS_*`).
7. Scripts: `migrate-firestore.ts`, `verify-firestore-migration.ts`, `import-sheets.ts`, `geocode-meetups.ts` and their npm commands (`placeMeetup()` already geocodes on save).
8. papaparse: CSV mode of `lib/allocations.ts` (`fetchAllocations`, `resolveAllocationsCsvUrl`); Apps Script mode only.
9. `allowedUserImportBatches` rule in `firestore.rules` (no code uses it).
10. Local, untracked folders on the developer's disk (approved, irreversible): `artifacts/`, `data/`, `.agents/` and `skills-lock.json`.

## Fixed in passing

- None needed: the pulled allocation-sheet change already removed `INITIAL_SUPER_ADMIN_EMAILS` from real sign-in. (`app/dashboard/events/[id]/page.tsx` still imports `INITIAL_EVENT_GROUPS` from mock data; that goes with demo mode in job 2.)

## Deploy note

Before merging, check that Vercel's `SHEET_ALLOCATIONS_URL` is the Apps Script `/exec` URL (with `SHEET_ALLOCATIONS_SECRET`). A published-CSV URL stops working after this change.

## Done when

`npm run typecheck` and `npm run build` pass; home, events, communities, meetups, study zone, IITM corner, Tak, login and the portal (demo mode: home, events, register, my tickets, admin events, registrations, content editor) load at 375px and desktop with no console errors; the diff is shown to the user before merge.

## Left to the builder

Commit boundaries, the exact list of unused animated icons (verified by import search at build time), and whether any redirect page must stay because it is role-dependent.
