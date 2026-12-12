# Codebase cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove every unused library, dead file, legacy data path and stale doc without changing anything a member or organiser sees.

**Architecture:** Pure removal on branch `cleanup/codebase`, one commit per task. The project has no unit-test suite; each task's test is: a grep proving the thing is gone or unused, then `npm run typecheck` and (where marked) `npm run build`. Final task checks pages in the browser.

**Tech Stack:** Next.js 16, React 19, TypeScript, npm.

**Spec:** `docs/superpowers/specs/2026-12-13-codebase-cleanup-design.md`

## Global Constraints

- No visual or behaviour change for members or organisers.
- Don't add npm dependencies; `npx knip` runs once without being added.
- Keep: framer-motion, lenis, firebase, firebase-admin, react-icons, lucide-react, zod, clsx, tailwind-merge, d3-geo, topojson-client, tw-animate-css, mapshaper, tsx, dotenv (if a kept script imports it), demo mode, community sheet, allocation sheet (Apps Script mode), Cloudinary.
- Every old URL keeps working (redirects).
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Comments explain why, plain language (AGENTS.md §7).

## Review Focus

- Old bookmarked URLs (`/profile`, `/my-registrations`, `/notifications`, `/admin`, `/super-admin`, `/admin/content`, `/super-admin/tenures`, `/super-admin/archived-users`) still land on the same page — Task 5 checks each with `curl -sI`.
- Leaderboard when `/api/leaderboard` fails: shows the empty leaderboard, not an endless loader — Task 3 keeps `emptyLeaderboard` on failure.
- Public pages with Supabase unconfigured: render empty lists, not crash — Task 6 returns `[]`.
- Sign-in when `SHEET_ALLOCATIONS_URL` is not an Apps Script URL: a clear `UNCONFIGURED`-style message, not a crash — Task 7.
- Toasts in the portal still appear after the Radix toast layer goes — Task 2 checks a portal toast in demo mode (Task 10).

---

### Task 1: Remove packages with no imports

**Files:** Modify `package.json`, `package-lock.json`

- [ ] **Step 1: Prove each is unused.** For each of `recharts sonner cmdk date-fns gsap three ogl vaul embla-carousel-react input-otp next-themes react-day-picker react-resizable-panels react-hook-form @hookform/resolvers xlsx @types/three` and every `@radix-ui/*` except `react-toast` and `react-tooltip`: `grep -rlE "from ['\"]<pkg>(/[^'\"]*)?['\"]" app components lib context hooks scripts types` → expect no output.
- [ ] **Step 2:** `npm uninstall <all of the above>`
- [ ] **Step 3:** `npm run typecheck` → exit 0.
- [ ] **Step 4:** Commit `Remove unused packages`.

### Task 2: Remove the dead Radix toast/tooltip layer

**Files:** Delete `components/ui/toast.tsx`, `components/ui/toaster.tsx`, `components/ui/tooltip.tsx`, `hooks/use-toast.ts`. Modify `app/providers.tsx` (drop `TooltipProvider`, `Toaster` imports and elements).

- [ ] **Step 1:** `grep -rn "use-toast\|ui/toast\|ui/toaster\|ui/tooltip" app components lib hooks context` → only the files being deleted and `app/providers.tsx`.
- [ ] **Step 2:** Delete files, edit providers, `npm uninstall @radix-ui/react-toast @radix-ui/react-tooltip class-variance-authority`.
- [ ] **Step 3:** `grep -rn "class-variance-authority" app components lib` → none. `npm run typecheck` → exit 0.
- [ ] **Step 4:** Commit `Remove unused Radix toast and tooltip layer`.

### Task 3: Replace React Query with the site's own fetch cache

**Files:** Modify `components/leaderboard/useLeaderboard.ts`, `hooks/useData.ts`, `app/providers.tsx`.

**Interfaces:**
- Produces: `useLeaderboard(tenure?: string): { data: LeaderboardData | undefined; isLoading: boolean }` (same shape `RegionLeaderboard.tsx:47` reads).
- Produces: `useContent(): { data: ContentData | undefined }` (same shape `components/home/Story.tsx:28` reads).
- Consumes: `loadFeed`, `peekFeed`, `useFeed` from `lib/feeds.ts`.

- [ ] **Step 1: `useLeaderboard`.** Mock mode: `useMemo` over `buildLeaderboard({...})` exactly as today. Live: `peekFeed` for first render, then `loadFeed('/api/leaderboard' + qs)`; when it resolves `null` set `emptyLeaderboard(tenure || DEFAULT_TENURE_ID)` and `console.warn('[leaderboard] could not load')`. `isLoading` is `data === undefined`.
- [ ] **Step 2: `useContent`.** `return { data: useFeed<ContentData>('/data/content.json') }`. Keep the exported types.
- [ ] **Step 3:** Remove `QueryClient`/`QueryClientProvider` and the `useState` used only for it from `app/providers.tsx`; `npm uninstall @tanstack/react-query`.
- [ ] **Step 4:** `grep -rn "@tanstack" app components lib hooks` → none. `npm run typecheck` → exit 0.
- [ ] **Step 5:** Commit `Use the shared feed cache instead of React Query`.

### Task 4: Delete dead components, icons and folders

**Files:** Delete `components/Navbar.tsx`, `components/home/EventDial.tsx`, `components/kz/Scene.tsx`, `components/ui/card.tsx`, `registry/`, `app/(portal)/`, `components/icons/animated/index.ts`, and every file in `components/icons/animated/` (incl. `huge/`) not reachable from an import outside that folder. Modify `components/icons/animated/README.md` (import-per-file only; drop the barrel example and removed icons).

- [ ] **Step 1:** For each of the four components: `grep -rn "<basename without ext>" app components lib` → no import.
- [ ] **Step 2: Icons.** Kept set = the 17 imported (`arrow-right bell check check-check chevron-left chevron-right circle-check-big circle-x icon info loader-circle party-popper refresh-cw rotate-ccw search triangle-alert undo-2`) plus anything those files import inside the folder (e.g. `animated-icon.tsx`). Delete the rest.
- [ ] **Step 3:** `npm run typecheck` → exit 0; `npm run build` → succeeds.
- [ ] **Step 4:** Commit `Remove dead components and unused animated icons`.

### Task 5: Turn redirect-only pages into config redirects

**Files:** Delete the 8 `page.tsx` files (`app/my-registrations`, `app/notifications`, `app/profile`, `app/super-admin/archived-users`, `app/super-admin/tenures`, `app/admin/page.tsx`, `app/super-admin/page.tsx`, `app/admin/content/page.tsx`) and any folder left empty. Modify `next.config.mjs` `redirects()`; `app/providers.tsx` (drop `/my-registrations`, `/notifications`, `/profile` from `isPortalRoute`).

- [ ] **Step 1:** Add to `redirects()`, all `permanent: false` (job 3 may reuse `/admin` and `/super-admin`): `/my-registrations→/dashboard/my-registrations`, `/notifications→/dashboard/notifications`, `/profile→/dashboard/profile`, `/super-admin/archived-users→/super-admin/historical-users`, `/super-admin/tenures→/super-admin/dashboard`, `/admin→/admin/dashboard`, `/super-admin→/super-admin/dashboard`, `/admin/content→/admin/content/council_members`.
- [ ] **Step 2:** Delete the pages; edit providers.
- [ ] **Step 3:** `npm run build` → succeeds. With `npm run start` (or dev), `curl -sI localhost:3000<old>` for all 8 → `307` with the right `location`.
- [ ] **Step 4:** Commit `Move redirect-only pages into next.config redirects`.

### Task 6: Remove the Google Sheets content fallback and one-off scripts

**Files:** Delete `lib/sheets.ts`, `scripts/migrate-firestore.ts`, `scripts/verify-firestore-migration.ts`, `scripts/import-sheets.ts`, `scripts/geocode-meetups.ts`, `scripts/meetup-geo-overrides.json` (if only those scripts read it). Modify `lib/content.ts`, `package.json` scripts, `.env.example`, `lib/api.ts` header comment.

- [ ] **Step 1:** In `lib/content.ts` drop the `sheets` import, `CONTENT_SOURCE` and `contentSource`; when Supabase env is missing, every getter returns `[]` (as the newer getters already do). Rewrite the header comment: Supabase is the source.
- [ ] **Step 2:** `grep -rn "contentSource\|CONTENT_SOURCE\|lib/sheets\|meetup-geo-overrides" app lib components scripts` → none after edits.
- [ ] **Step 3:** Remove npm scripts `migrate:firestore`, `verify:firestore-migration`, `import:sheets`, `geocode:meetups`. Remove `CONTENT_SOURCE` and `SHEET_EVENTS_URL…SHEET_MEETUPS_URL` block from `.env.example` (keep `SHEET_ALLOCATIONS_*`). If no kept script imports `dotenv`, `npm uninstall dotenv`.
- [ ] **Step 4:** `npm run typecheck` → exit 0.
- [ ] **Step 5:** Commit `Remove the Google Sheets content fallback and one-off scripts`.

### Task 7: Allocation sheet via Apps Script only; drop papaparse

**Files:** Modify `lib/allocations.ts`, `.env.example`, `package.json`.

- [ ] **Step 1:** Delete `fetchAllocations`, `resolveAllocationsCsvUrl` and the `Papa` import. In the lookup, a non-Apps-Script `SHEET_ALLOCATIONS_URL` returns `{ status: 'UNCONFIGURED', message: 'House allocation sheet must be the Apps Script /exec URL (scripts/allocations-sheet.gs).' }`. Update header comment.
- [ ] **Step 2:** `.env.example`: describe only the Apps Script `/exec` URL + secret.
- [ ] **Step 3:** `npm uninstall papaparse @types/papaparse`; `grep -rn "papaparse" app lib components scripts` → none; `npm run typecheck` → exit 0.
- [ ] **Step 4:** Commit `Read the allocation sheet through Apps Script only`.

### Task 8: Drop the unused Firestore rule

**Files:** Modify `firestore.rules` (remove `match /allowedUserImportBatches/{batchId}` block).

- [ ] **Step 1:** `grep -rn "allowedUserImportBatches" app lib components context scripts` → none.
- [ ] **Step 2:** Remove the block. (Not deployed here; the next `npm run firebase:deploy-rules` picks it up.)
- [ ] **Step 3:** Commit `Remove unused Firestore rule`.

### Task 9: Delete local untracked folders

**Files:** `artifacts/`, `data/`, `.agents/`, `skills-lock.json` (all gitignored; approved, irreversible).

- [ ] **Step 1:** `git check-ignore artifacts data .agents skills-lock.json` → all four listed (confirms nothing tracked is lost).
- [ ] **Step 2:** `rm -rf artifacts data .agents skills-lock.json`. Remove their now-pointless lines from `.gitignore` only if nothing else writes there (`data/geo-src` is still written by `npm run geo:build` → keep `/data/`).
- [ ] **Step 3:** `npm run typecheck` → exit 0. No commit unless `.gitignore` changed.

### Task 10: Docs, cross-check and full verification

**Files:** Rewrite `readme.md`; modify `AGENTS.md` (§2 stack: drop GSAP and Google Sheets legacy feeds; §5 table: drop the Google Sheets row and the "Supabase is in Europe" note stays until job 2; mention allocation sheet is Apps Script only).

- [ ] **Step 1:** `npx knip --no-progress` → review: anything else reported unused is either removed (if clearly dead and in scope) or noted in the final report. No config file is committed.
- [ ] **Step 2:** Write `readme.md` (what the project is, stack, `npm run dev/build/typecheck`, demo mode, pointer to AGENTS.md) and update AGENTS.md.
- [ ] **Step 3:** `npm run typecheck` and `npm run build` → both succeed.
- [ ] **Step 4: Browser check** (demo mode, `dev-mock` launch config) at 375px and desktop: `/`, `/events`, `/communities`, `/meetups`, `/study`, `/iitm`, `/tak`, `/login`, `/dashboard`, `/dashboard/events` → register for an event (ticket appears, a toast shows), `/dashboard/my-registrations`, `/dashboard/house-cup` (leaderboard renders), `/admin/events`, `/admin/registrations`, `/admin/content/council_members`. No console errors.
- [ ] **Step 5:** Commit `Update readme and AGENTS.md after cleanup`. Show the user `git diff --stat main...cleanup/codebase`.
