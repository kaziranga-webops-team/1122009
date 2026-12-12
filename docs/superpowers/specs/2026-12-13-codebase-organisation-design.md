# Codebase organisation — design

Status: approved 13 Dec 2026. Follows the cleanup (same branch, `cleanup/codebase`). The Supabase move comes later.

## Why

The cleanup removed dead code but left the layout as it grew: 34 loose files in `lib/`, a two-file `hooks/` folder, a lone component at the top of `components/`, stale notes in `docs/` and unused CSS. The owner wants every file where you'd look for it.

## Goals

- `lib/` grouped by topic; `hooks/` gone; no stray files.
- Unused CSS classes and keyframes removed; `kz-scene.css` folded away.
- `docs/` holds current docs only, grouped.
- AGENTS.md's folder map matches.

## Non-goals and anti-goals

- No behaviour or visual change.
- The four large screen files (EventForm, RegistrationModal, ContentManager, RoleManager) are not split: the dashboards job rebuilds them.
- Firebase files and `lib/portal/firebase/` stay until the Supabase move. CLAUDE.md, GEMINI.md, .cursorrules stay (each tool reads its own).

## Approaches

1. **Topic folders (chosen):** everything about meetups, communities, study… in one place.
2. Server/client layer folders: rejected, a fix to one feature would touch several folders.
3. Leave `lib/` flat, rename only: rejected, doesn't fix finding things.

## Target layout

```
lib/core/         utils, feeds, safeHtml, theme, contrastCta, firebase
lib/content/      content, api, site, siteImages, siteImageSlots, siteSections,
                  siteSectionsList, announcementBar, heritage, posters, useContent (from hooks/useData)
lib/communities/  communities, communityJoin, communitySheet
lib/council/      council, councilProfile, rcs
lib/events/       events, leaderboard
lib/meetups/      meetups, geocode
lib/study/        (existing) + iitm, iitm-data.json, officialChannels
lib/media/        youtube, youtubePreview
lib/auth/         allocations
lib/tak/          useLikes (from hooks/useLikes)
lib/portal/utils/ + validation/schemas.ts
components/shared/NavProgress.tsx
docs/design/      portal-redesign-strategy.md, IMAGE-PROMPTS.md, system-design.html
```

`docs/handoff-communities-profiles.md` is deleted (stale handoff; git keeps it).

## Method

`git mv` each file, then rewrite every import specifier (static, dynamic `import()`, type `import()`) across `app components lib context scripts`; fix relative imports inside moved files. CSS: a script lists every class/keyframe defined in the five CSS files and searches the code (tsx/ts, including built class strings); unused ones are removed, then pages are checked in the browser.

## Done when

typecheck and build pass; no file left in `hooks/` or loose in `lib/`; public pages and demo-mode portal look unchanged at 375px and desktop; AGENTS.md map updated; whole-branch review.
