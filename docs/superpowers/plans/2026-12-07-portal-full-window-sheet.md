# Portal Full-Window Sheet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On wide screens, the portal website editor's sheet fills the window from under its toolbar to the bottom and from the sidebar to the right edge, scrolling inside itself like Google Sheets.

**Architecture:** One measuring hook sizes and places the sheet's wrapper from live page geometry (sidebar edge, window edges, its own top), re-measured on resize and layout changes. The wrapper drops its box styling; the table, sticky header/columns, drag, sort and arrows are untouched.

**Tech Stack:** Next.js 16 / React 19 / TypeScript, Tailwind v4. No test runner in the project: checks are `npm run typecheck`, `npm run build`, and geometry measured in the browser.

**Spec:** `docs/superpowers/specs/2026-12-07-portal-full-window-sheet-design.md`

## Global Constraints

- Wide screens only (the existing `wide` flag from `useWideScreen()`); phones keep the card list unchanged.
- No change to data, permissions, API routes, inline editing, drag to reorder, sort, filters, search or the column arrows.
- The grid is never taller than the window; the page does not scroll on a sheet screen.
- Toolbar, title and area tabs above the grid stay visible.
- Don't commit unless the user asks (house rule).

## Review Focus

1. Collapsing/expanding the portal sidebar (72 px ↔ 240 px): the sheet's left edge follows the sidebar's right edge.
2. Toolbar wrapping to two lines (filters, order note) or the announcement bar appearing/disappearing: the sheet's top moves and its height shrinks so the page still doesn't scroll.
3. Window resize, including crossing the `wide` breakpoint: no horizontal page scroll; below the breakpoint the card list shows with no leftover negative margins.
4. A short table (2–3 rows): the grid still runs to the window bottom (empty area below rows), no gap of page background.
5. Inline edit row open: editing still scrolls the edited row into view inside the grid.

---

### Task 1: Full-window sheet wrapper

**Files:**
- Create: `components/portal/admin/useFullWindow.ts`
- Modify: `components/portal/admin/ContentManager.tsx` (the `showSheet` branch, ~lines 801–837)

**Interfaces:**
- Produces: `useFullWindow(enabled: boolean): { ref: React.RefCallback<HTMLDivElement>; style: React.CSSProperties }`
  - `style` = `{ marginLeft: -gapLeft, marginRight: -gapRight, height: window.innerHeight - top }` when enabled, `{}` otherwise.
  - `gapLeft` = wrapper's `getBoundingClientRect().left` minus the right edge of `aside` inside the portal shell (the `Sidebar`; 0 if hidden). `gapRight` = `window.innerWidth - rect.right` (exclude the vertical scrollbar via `document.documentElement.clientWidth`). `top` = `rect.top` measured with the page scrolled to its top.
  - Re-measure on: `resize`, a `ResizeObserver` on the wrapper's parent and on the sidebar `aside`, and a `MutationObserver` on `document.documentElement` `class` (the `kz-announce` toggle). Measure in `requestAnimationFrame`; skip setState when values are unchanged.

- [ ] **Step 1: Write `useFullWindow` in `components/portal/admin/useFullWindow.ts`** with the signature and measuring rules above.
- [ ] **Step 2: Use it in `ContentManager`'s sheet branch.** Outer wrapper: drop `rounded-xl border bg-surface-raised`, keep `relative overflow-hidden`, add `border-t border-hairline bg-surface-raised`, attach `ref` and `style`. Inner scroller: replace `max-h-[calc(100vh-13rem)]` with `h-full`. Pass `enabled = showSheet` (already wide-only).
- [ ] **Step 3: Stop the page scrolling under it.** While enabled, add class `ed-full-sheet` to `document.documentElement`; in `app/portal.css` add `:root.ed-full-sheet #main { padding-bottom: 0; }` and `:root.ed-full-sheet body { overflow: hidden; }` (removed on unmount/disable).
- [ ] **Step 4: Typecheck.** Run: `npm run typecheck` — Expected: no errors. Run: `npx eslint components/portal/admin` — Expected: no errors or warnings.

### Task 2: Verify in the browser

**Files:** none (verification only).

- [ ] **Step 1: Build and serve.** Run: `npx next build` — Expected: `Compiled successfully`. Start `prod-preview` (port 3100).
- [ ] **Step 2: Sign-in.** Ask the user to sign in to the portal in the browser pane at `http://localhost:3100/login` (real account; nothing is written).
- [ ] **Step 3: Measure at 1280×800 on `/admin/content/council_members`.** In the page, check: sheet wrapper `left` = sidebar `right` (±1 px); wrapper `right` = `document.documentElement.clientWidth` (±1 px); wrapper `bottom` = `innerHeight` (±1 px); `document.documentElement.scrollHeight === innerHeight` (page doesn't scroll); header row stays at the grid top after scrolling the grid down 400 px.
- [ ] **Step 4: Review Focus checks.** Collapse the sidebar → re-run the left-edge check. Resize to 1024×700 and 1440×900 → re-run all edge checks. Resize to 375×812 → card list shows, `scrollWidth === innerWidth`. Open a short table (`/admin/content/course_channels` filtered to one level, or any with ≤3 rows) → wrapper bottom still = `innerHeight`. Open a row's inline edit → the row is visible inside the grid.
- [ ] **Step 5: Screenshot** the council sheet at 1280×800 for the user.
