# Codebase organisation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move files into topic folders and remove unused CSS, with no behaviour change.

**Architecture:** One move map applied by a script (`git mv` + import rewrite), typecheck after each task, build + browser check at the end.

**Tech Stack:** Next.js 16, TypeScript, Tailwind v4 CSS.

**Spec:** `docs/superpowers/specs/2026-12-13-codebase-organisation-design.md`

## Global Constraints

- No visual or behaviour change. No new dependencies.
- Imports use the `@/` alias after moves (relative only within the same folder).
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- A dynamic or type-only `import('@/lib/…')` missed by the rewrite → typecheck catches type ones; `grep` for old paths catches strings.
- `@/lib/iitm-data.json` JSON import still resolves after the move.
- CSS class used only via a built string (e.g. `` `kz-${tone}` ``) wrongly judged unused → the CSS script treats any class whose prefix appears in a template string as used; browser check of every public page.
- Keyframes referenced only from other CSS (`animation: kz-x`) count as used.
- Docs or comments pointing at old paths (`lib/sheets`, `hooks/`, `docs/portal-redesign-strategy.md`) updated.

---

### Task 1: Move lib files and hooks into topic folders

**Files:** all of the spec's target layout except docs and CSS.

- [ ] **Step 1:** Run the move script (map from the spec): `git mv`, then replace each `@/lib/<old>` / `@/hooks/<old>` specifier with the new path in every `.ts/.tsx/.mjs` under `app components lib context scripts`; fix `hooks/useLikes.ts`'s `../lib/firebase` and `mockStore.ts`'s `../utils/…`.
- [ ] **Step 2:** `grep -rnE "@/lib/(utils|feeds|api|content|communities|…)['\"]" ` for every old path → none; `ls lib/*.ts hooks` → nothing.
- [ ] **Step 3:** `npm run typecheck` → exit 0. Commit `Group lib into topic folders`.

### Task 2: Stray component and portal validation

- [ ] **Step 1:** `git mv components/NavProgress.tsx components/shared/NavProgress.tsx`, `lib/portal/validation/schemas.ts → lib/portal/utils/schemas.ts`; rewrite imports.
- [ ] **Step 2:** typecheck → 0. Commit `Move stray files next to their kin`.

### Task 3: Docs

- [ ] **Step 1:** `git mv` the three docs into `docs/design/`; `git rm docs/handoff-communities-profiles.md`; update references (AGENTS.md line 3 and any others: `grep -rn "portal-redesign-strategy\|IMAGE-PROMPTS\|system-design" --include=*.md --include=*.ts* .`).
- [ ] **Step 2:** Commit `Group design docs`.

### Task 4: Remove unused CSS

**Files:** `app/globals.css`, `app/kz.css`, `app/kz-calm.css`, `app/kz-scene.css`, `app/portal.css`.

- [ ] **Step 1:** Script lists every `.class` selector and `@keyframes` name per file and counts uses in `app components lib` (`.ts/.tsx`, plus `animation:`/`animation-name:` in CSS for keyframes). A class counts as used if its full name appears, or if a prefix ending in `-` appears in a template string.
- [ ] **Step 2:** Remove unused rules (whole rule blocks; a selector list keeps its used members). Move `kz-marquee` keyframes + class into `kz.css`, delete `kz-scene.css` and its `@import` in `globals.css`.
- [ ] **Step 3:** typecheck → 0; build → 0. Commit `Remove unused CSS`.

### Task 5: AGENTS.md, verification, review

- [ ] **Step 1:** Update AGENTS.md §3 folder map (lib topic folders, components/shared, docs/design) and every path mentioned elsewhere in AGENTS.md (`grep -n "lib/\|hooks/" AGENTS.md`, check each still exists).
- [ ] **Step 2:** build → 0. Browser (dev-mock) at desktop and 375px: `/`, `/events`, `/communities`, a community page, `/meetups`, `/council`, `/study`, `/iitm`, `/tak`, `/contributors`, `/login`, `/dashboard`, `/dashboard/house-cup`, `/admin/events`. Compare with screenshots taken before Task 4. No app console errors.
- [ ] **Step 3:** Commit `Update AGENTS.md folder map`. Whole-branch review of this plan's range.
