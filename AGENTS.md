# Kaziranga House: project guide for coding agents

This file tells any coding agent or new contributor how this project works, what exists, and how to change it safely. Read it before editing. Deeper design notes are in `docs/design/` (portal strategy, system design, image prompts for the site pictures).

## 1. What this is

Kaziranga House is one of the student houses of the **IIT Madras BS degree** (an online programme, so members live all over India). This repo is the house's:

- **Public website**: home, communities, council, meetups, events, Kaziranga Tak (news show + meme wall), Study zone, IITM corner.
- **Member portal** (`/dashboard`, `/admin`, `/super-admin`): members register for events, track their tickets, see the region leaderboard; organisers run events; super admins manage people and edit the public site.

Audience: students on phones first, laptops second. Copy is plain English, sentence case, friendly, short.

## 2. Stack and commands

- Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4.
- Motion: framer-motion 12 (import from `framer-motion`), Lenis smooth scroll (public site only, never inside the portal).
- Data: Firebase (Auth + Firestore), Supabase (Postgres over REST) for website content, Cloudinary (images), Google Sheets through Apps Script only (house allocation, community heads' workspace), a public Google Calendar `.ics` (academic dates).
- Client fetching: `lib/core/feeds.ts` (`useFeed`, `loadFeed`) is the one shared cache for public data; there is no React Query.
- Icons: `lucide-react`; animated versions in `components/icons/animated/` (see its README).

```
npm run dev          # dev server on :3000 (uses .env.local)
npm run build        # production build (also the strictest compile check)
npm run typecheck    # tsc --noEmit
```

**Demo mode (no sign-in needed):** set `NEXT_PUBLIC_USE_MOCK_FIREBASE=true` and run the app. The portal then signs you in as a demo user and uses in-browser test data (`lib/portal/firebase/mockData.ts`, `mockSeed.ts`, stored in localStorage via `mockStore.ts`). A launch config named `dev-mock` exists in `.claude/launch.json` for tools that read it. Only one `next dev` can run per folder; stop any other first. Clear localStorage keys starting `kazi_` to reset demo data.

Never commit `.env*` files or service-account keys. `.env.example` lists every variable.

## 3. Folder map

```
app/                      routes (App Router)
  page.tsx                public home
  communities|council|meetups|events|tak|study|iitm/   public pages
  dashboard/              member portal (home, events, my-registrations = "My registrations", house-cup, profile, notifications)
  admin/                  organiser screens (events, registrations, announcements, community pages, website content editor)
  super-admin/            people, roles, access list, audit log, tenures
  api/                    server routes (see section 5)
  styles/site/            public-site design system (kz.css, kz-calm.css)
  styles/portal/          portal tokens, utilities, components, retro pieces, folk art, shell
  globals.css             Tailwind setup, theme and base styles; imports everything in styles/
  providers.tsx           global providers; decides portal shell vs public pages
components/
  kz/                     public-site building blocks (header/, footer, hero, motifs, TicketCard)
  home/                   home page (KzHome) and its sections: story/, rangoli/, KzEvents + MomentumRail...
  communities/ council/ events/ meetups/ study/ iitm/ tak/ contributors/ legal/   one folder per public page:
                          the page component (e.g. iitm/IitmCorner.tsx, council/council-page/) and its parts
  leaderboard/            region leaderboard (podium + standings)
  shared/                 used by both the site and the portal: NavProgress, CdnImage, NotFound
  portal/
    layout/               shell: Sidebar, Navbar (top bar), BottomNav (phones), AccountMenu, Sheet, command-palette/, navConfig
    ui/                   base components (Button, Card, Modal, Field, DataTable, Toast...)
    fx/                   interaction kit (notification-stack/, registration-receipt/, account-card/, buttons/...) + README
    patterns/             Indian folk-art patterns and region-art/ + README
    home/                 portal Home (PortalHome) and blocks/
    events/               member event screens: member-events/ (the Events page), activity-page/ (one event's page), registration-modal/
    tickets/ profile/ notifications/ communities/ login/ team-invitation/   one folder per member screen
    admin/                organiser screens: event-form/ (CreateEvent, EditEvent), events-list/, event-results/,
                          registrations/, insights/, announcements/, community-pages/, contributors/, content-manager/
    super-admin/          overview/, role-manager/, past-members/, activity-log/, TenureManager
  icons/animated/         animated icon set + README
context/                  AuthContext, NotificationContext, TenureContext
lib/                      data access and helpers, by topic (see section 5)
  core/                   utils (cn), feeds (shared client cache), firebase, theme, safeHtml
  content/                public content: server.ts (Supabase reads), api.ts (client fetchers + row types),
                          site images/sections, announcement bar, useContent
  communities/ council/ events/ meetups/ study/ media/ auth/ tak/   one folder per topic
  portal/                 portal logic: permissions, roles, API clients, utils/, firebase/ (paths, demo data)
types/portal.ts           portal data types (EventItem, Registration, UserProfile, NotificationItem...)
docs/design/              portal strategy, system design, image prompts
docs/superpowers/         design specs and implementation plans, one pair per piece of work
public/                   images (regions/, hero/, heritage/ = the Contributors kantha), logos, fonts (Akasha), geo/ map data
```

## 4. Portal structure

- **Roles** (`types/portal.ts`): `USER`, `COMMUNITY_HEAD`, `RC` (regional coordinator), `ADMIN`, `SUPER_ADMIN`. All checks live in `lib/portal/permissions.ts`; use those helpers, never compare role strings in components.
- **Navigation** (`components/portal/layout/navConfig.ts`): Member (Home, Events, My registrations ("Registered" on the phone bar), Leaderboard, Communities) for everyone; Organise (and Website for roles that edit part of the site) for other organisers. The super admin gets **five places, never more** (`SUPER_ADMIN_HUBS`): Events (events, registrations, insights), Announcements (portal posts, Website bar, community pages), People (overview, members & roles, contributors, past members, activity log), Website (council, sessions & results, meetups, gallery, Kaziranga Tak, site images, sections) and Study zone (academic calendar, revision sessions, study resources, YouTube channels, study links, IITM corner). Each place's screens are the tab row at the top of its pages (`AdminNavTabs` picks it from the path via `hubFor`); add a screen as a tab, not a sidebar link. Desktop: full-height sidebar with **+ New** at the top (`SidebarCreate.tsx`, the same role-aware list as the phone's +), the member places, then Organise: other organisers' screens listed directly (their tab row shows on phones only), the super admin's five hubs (events hub named "All events", so it never clashes with members' Events). Tablet: icon rail. Phone: a pale floating tab bar (`BottomNav.tsx`; radius 16px, active item 12px) with Home first, in the sidebar's order, the "Organise"/"Manage" sheet as its last item for organisers (the same tile board as the Manage page at `/admin`, `ManageBoard.tsx`, built by `manageBoard()` in navConfig), and above its right end a + button (`CreateMenu.tsx`) that lists only what the role may add (`createActions` in `createActions.ts`); plus the account page from the top-right avatar (with "View the portal as" for admins). Search is typed in place in the top bar, results dropping down under it (`command-palette/InlineSearch.tsx`; ⌘K focuses it); there is no pop-up.
- **Organisers' Home** starts with "Needs you" (`components/portal/home/OrganiserDesk.tsx`, logic in `lib/portal/organiserQueue.ts`): results owed, events closing within 3 days, drafts, each linking to the exact screen. Nothing on Home repeats the + button. Each event has its own page, `/admin/events/[id]` (`components/portal/admin/event-hub/`): details, actions, numbers and its sign-ups with export; the events list, Needs you and `/admin/registrations?event=<id>` all lead there. Design notes: `docs/design/portal-organiser-redesign.md`.
- **Automatic member access**: Sign-in checks the house allocation sheet through its private Apps Script web app only (`scripts/allocations-sheet.gs`; `SHEET_ALLOCATIONS_URL` is its `/exec` URL plus `SHEET_ALLOCATIONS_SECRET`; `lib/auth/allocations.ts`, `POST /api/auth/verify-access`; the sheet is never published as CSV) with columns `Student_Email`, `Term`, `Allocated_House`, `Allocated_Region`. Members allocated to Kaziranga House are auto-approved and have `term`, `house`, `region`, and `allocatedRegion` synced onto their profile (locked against user edits in UI and Firestore rules); everyone else is auto-declined. Roles are given from People → Members & roles after first sign-in.
- **Announcement bar** (`lib/content/announcementBar.ts`, `components/kz/AnnouncementBar.tsx`, `GET/PUT /api/site-announcements`, Firestore `siteSettings/announcementBar`): big news under the website's navbar, at the top of the portal and as a card on the Events page. Super admins run it at Announcements → Website bar: the On/Off switch and each announcement's Showing/Hidden switch save at once; words, links, looks, dates and places need "Save changes". Until the first save it shows `STARTING_ITEMS` (Margazhi 27). **Artwork**: the `Art` slot in `AnnouncementBar.tsx` (marked ANNOUNCEMENT ARTWORK) holds the drawing for each look (now Margazhi's plane on a dashed path); change it per big announcement to echo that event's branding.
- **Events** live in Supabase (`house_events`, festivals in `main_events`). Members only ever see *events*, never "activities": one Events page (`/dashboard/events`) of poster cards (tall 4:5 poster, then a name box; never cropped) with a category switch beside the title. The portal home's "Events picked for you" uses the same poster card (`member-events/PosterTile.tsx`), four across, a sideways row on phones. A **festival is a label, not a page** (`lib/portal/festivals.ts`): an event in one names it on its card and its page; a festival that is on gets a banner at the top of Events, and tapping it (or `?festival=<id>`) narrows the same page, with a chip to clear it. Single events belong to the hidden group `standalone` ("Single events", `NO_FESTIVAL_ID`), so links keep their shape; it is never shown as a festival, and the event form's Festival picker defaults to None. An event's page is `app/dashboard/events/[id]/subevents/[subEventId]`; `/dashboard/events/[id]` only redirects old festival links. Event screens use only theme colours (they work in dark mode) plus `--event-accent` (gamosa red by day, marigold at night) for icons, links and round numbers; no pink, no blinking dots. Members stop seeing an event in the list once it has ended and its results are out (organisers see everything, with a Past section). Each event is a card (poster in a tall 4:5 frame, then a name box; a soft neutral edge, never a coloured border that could clash with a poster); festivals on now are forest panels opened by a gamosa strip. An event's page: on a laptop the left holds the poster (a soft glow in its own colours, no coloured frame) and, under it, registration in a lit card that stays in view while reading (a post-office stamp says where it stands: OPEN till a date, IN, FULL, CLOSED; rulebook slip right before Register); the right reads the title, the facts, then About, the numbered **rounds** (`rounds` in `extra`, edited under About in the event form), results and guests; on a phone the registration card comes after the story and Register also rides above the tab bar. **Organised by**: `communitySlug` plus `organisers` (regions, communities, people; saved in `extra`), merged by `organisersOf` in `lib/portal/organisers.ts`; nobody named shows Kaziranga House.
- **Registration flow**: Register → one-step form pre-filled from the profile (`components/portal/events/registration-modal/`) → a printed ticket (`fx/registration-receipt/`, loaded lazily) → tear the stub or tap anywhere to close. The registration is saved before the ticket appears.
- **Notifications**: Firestore `notifications`, addressed to a user id/email, `GLOBAL`, or `SUPER_ADMIN`. The bell opens a plain list in place (a bottom sheet on phones, a panel under the bell on wider screens; `components/portal/notifications/`), with "See all" for the full page, grouped by day; toasts use the swipe stack (`useToast()` API in `components/portal/ui/Toast.tsx`).
- **Region leaderboard** (shown as "Leaderboard"; the route is still `/dashboard/house-cup`). The portal page is a plain title, the member's own region with the gap to the next place, the top three as flat cards with each region's city art (1st in the middle and highest, 2nd left, 3rd right), then the list. No up/down movement markers and no animations: `lib/events/leaderboard.ts` (pure scoring; +1 per confirmed participant once the event has happened; 10/7/5/3 for winner, runner-ups, honourable mention, matched by roll number, team name or name) and `GET /api/leaderboard` (aggregate only, no personal data, cached 5 min). Shown only on `/dashboard/house-cup`.
- **House forms** (replace Google Forms): organisers build at `/admin/forms` (templates, edit in place, saves by itself; Questions / Settings / Responses tabs; `components/forms/builder/`), members fill at `/f/[id]` (`components/forms/fill/`), outside the portal shell. Two layouts per form: all questions at once (default, like Google Forms) or one at a time (keyboard shortcuts). Blocks: answers of 13 kinds, plus **Section** (a heading that starts a part) and **Agreement** (a required tick box). Conditions ("only ask if"), prefill from the profile, members-only, one response each, closing time, response limit, thank-you screen with a link, drafts kept in the browser. Rules shared by browser and server in `lib/forms/logic.ts`; every write goes through `/api/forms` (Firestore `forms/{id}` and `forms/{id}/responses`, checked again in a transaction); responses: summary, table, CSV. Who may manage a form: `canManageForm` in `permissions.ts`. Buttons: `components/forms/ui/FormButton.tsx` (solid ink for the one main action).
- **Website content editor** (`/admin/content/[resource]`, `components/portal/admin/content-manager/`): one sheet per Supabase table. Lists with a website order are arranged by **dragging rows** (grip handle or arrow keys); `sort_order` is never typed by hand (`content-manager/DragRow.tsx` computes it). Resources: events, council_members, gallery_items, meetups, episodes, study_links, revision_sessions, academic_dates, study_resources, iitm_links, course_channels, site_images, site_sections.

## 5. Data and server routes

| Source | Where | Used for |
|---|---|---|
| Supabase (Postgres REST) | `lib/content/server.ts`, `app/api/admin/content/[resource]` | everything the public site shows that admins edit (no fallback: unconfigured means empty lists) |
| Firestore (client + `lib/portal/firebase/admin.ts` on the server) | `lib/portal/*`, `context/*` | users, roles, events, registrations, notifications, `linkReports` |
| Google Calendar (public `.ics`) | `app/api/iitm-calendar` (env `IITM_CALENDAR_ICS` overrides the feed) | academic dates and deadlines, cached 30 min |
| Cloudinary | `app/api/admin/upload` | image uploads |
| Google Sheets via Apps Script (`scripts/community-sheets.gs`, env `COMMUNITY_SHEET_URL`/`_SECRET`) | `lib/communities/communitySheet.ts`, `app/api/communities/{events,join}` | community heads' workspace and join requests (below) |

**Regions**: Firestore lives in Mumbai (`asia-south1`), so `vercel.json` runs the server code in Vercel's Mumbai region (`bom1`); left on the default (Washington, `iad1`) every portal action crossed the world twice. Supabase is in Europe; its public feeds are cached for 5 minutes, so its distance is rarely felt.

**Portal speed**: member pages keep their last load for the visit (`lib/portal/pageCache.ts`) and show it at once on return, refreshing quietly; Firestore keeps a device copy (`persistentLocalCache` in `lib/core/firebase.ts`); sign-in reads the access list and profile together. Ask Firestore for independent things in parallel (`Promise.all`), never one after another.

Client code only calls `/api/*`; sheet URLs and keys stay on the server. `useFeed(path)` in `lib/core/feeds.ts` is the shared cached client fetch.

**Academic calendar**: `useAcademicDates()` in `lib/study/calendar.ts` merges the Google Calendar feed with dates added in the portal (deduplicated) and is the single source for the Study zone and IITM corner calendars (`components/study/hub/AcademicCalendar.tsx`). Titles are classified into kinds (Quiz, OPPE, End term, Deadline...) by `kindFromTitle`.

**Meetup map pins**: organisers write only the venue (city and state optional). When a meetup is saved, `placeMeetup()` in `lib/meetups/geocode.ts` looks it up on OpenStreetMap Nominatim (one request a second, cached) and fills latitude, longitude and any blank city, district or state; typed coordinates win, and the editor shows a note when a place is approximate or not found.

**Communities**: each community has a page at `/communities/[slug]` (head card, its events, Join community). Logos go in `public/images/communities/<slug>.png` and are picked up by themselves (`CommunityPatch` falls back to the icon). Heads manage their community from a Google Sheet, "Kaziranga Communities - Workspace": an About tab (head name, photo, note, links) and one events tab per community; it is read through the Apps Script web app and merged with the portal editor (`/admin/community`; the sheet wins for head and links) and the main events feed. **Join community** needs a portal sign-in (signed out → `/login?redirect=…?join=1`, which reopens the form). The form (`components/communities/join-community/`, questions in `lib/communities/communityJoin.ts`) is the same on every page and mirrors the house's Google Form; the page's community is pre-ticked. `POST /api/communities/join` checks the answers, keeps a copy in Firestore `communityJoins/{slug}_{uid}` and appends a row to "Kaziranga Communities - Join requests" (All requests + each chosen community's tab).

**Footer** (`components/kz/KzFooter.tsx`): the house's name, the social icons, then The house, Gatherings and Learn. **Discord**: `DISCORD_URL` in `components/kz/header/constants.ts` is empty while the server is being set up, so its footer icon shows "Soon" and is not a link; paste the invite link there and it becomes one.

**Public navbar** (`components/kz/header/`; `KzHeader.tsx` holds its state, the announcement fold and the solid-bar rule): the house's name, then Study zone, IITM corner, Events, Council, Meetups and "The house", a menu (hover or click) with Contributors, Internal communities and Kaziranga Tak. Keep the bar to about six items so the name fits at a laptop's normal zoom. The phone menu is every page in one plain list, Home first. The portal button is house red on the cream bar.

**Hero rangoli** (`components/home/rangoli/`: `powder.ts` is the grain physics, `useRangoliPowder.ts` the canvas loop): a real powder picture (never vector, no diyas) turning slowly. A hand scatters its powder as single-pixel grains with simple physics (lift, gravity, bounce, friction); flying grains are drawn on a canvas covering the whole hero (z 5: under the postcards and the words), so they can spread across most of it before flying home.

**IITM corner** (`components/iitm/IitmCorner.tsx`): about IIT Madras for its BS students, not exam prep (that, and the academic calendar, live in the Study zone). Order: search in the opener; "Used most" (the four most-used links under a visible heading; short names via `shortTitle`, no URLs shown); Exams and your account (Exams, Your account, Rules and guidelines, three across on a laptop, equal heights); Help and careers (two across, equal heights); student life as tiles, four to a row on a laptop; then IIT Madras's official YouTube channels (`lib/study/officialChannels.ts`, shown like YouTube's channel header: banner, logo, handle, counts). Each link shows once (the used-most four are left out of their groups unless searching), and every link has a plain line on what it is (`describe`, e.g. Score Checker: your latest quiz and exam scores). No jump-link bar. No old museum paintings and no Study zone shortcuts here.

**YouTube previews** (`lib/media/youtubePreview.ts`, `/api/channel-previews`, `/api/official-channels`): read from YouTube's public pages and RSS feeds, no API key; the small parsed result is cached 6 hours with `unstable_cache` (raw channel pages are over 2 MB and must not go in the fetch cache). The Study zone's YouTube page shows logo-led rows (no video thumbnails). **Their logos and banners load through Cloudinary** (`components/shared/CdnImage.tsx`, at the size shown, with a fallback if one fails): YouTube's image server answers bursts of direct requests with 429, which showed as broken images. Show any other site's pictures the same way.

**Announcement bar placement**: above the navbar, folding away once the page is scrolled; each announcement is one big link; × hides it until the next page load.

**Study zone overview** (`components/study/hub/HubOverview.tsx`), in the order students need it: the next exam (a chip to the calendar); **Handbooks and grading** first, one folder per programme (`ProgrammeFolder.tsx`: the house's own colours like the tool cards, the folder's back a shade deeper, a sloped tab with its code, its name and two always-visible buttons, Handbook and Grading, so a phone needs no hover; two pages peek out on hover, and on touch screens; two across on phones and tablets, four from laptop width; the peeking pages are placed by percentage so they stay inside the folder); the four tool cards two by two beside the IITM corner card (coloured cards with an animated Lucide icon from `StudyIcons.tsx` that moves on hover and once when the row comes into view; no uploaded pictures); then the calendar across the page (exams only by default; "Link out of date?" under it), then the pink study circle as a full-width strip. Keep it tidy: no textures or patterns. Notes and YouTube channels pick a level, and Revision sessions a degree, with the same plain underline tabs (`components/study/UnderlineTabs.tsx`, no counts); note cards are flat with a tinted icon tile, phones open Notes in the list view, and revision recordings are compact rows on phones. On phones and tablets the tool pages' "All tools" drawer slides in from the right, under its button. **No short links**: the handbook/grading fallbacks are direct Google Docs links, and the study-links and study-resources feeds swap any tinyurl/bit.ly link for where it leads when they refresh (`lib/content/directLinks.ts`), so a tap opens the document without a detour. Tilted link arrows "whoosh" on hover with `kz-whoosh` (in `kz.css`, the arrow needs a `group` ancestor), here and on the IITM corner.

**Link reports**: anyone can report an out-of-date link from the Study zone or IITM corner (`components/study/ReportLink.tsx` → `POST /api/link-reports`). Reports are stored in Firestore `linkReports` and super admins get a notification pointing to the right editor. Rate limited per IP.

## 6. Design system and rules

Two visual languages that share a palette:

- **Public site ("kz")**: `app/styles/site/kz.css`. Colours: cream `#f5e9cf`, ink `#1c130c`, forest `#0f5e48`, gamosa red `#c8102e`, marigold `#f6b51e`, cobalt `#2343b8`, rani `#e2387a`, brass `#9c5d14`. Type: Yatra One (titles, `.kz-serif`/`.kz-display`), Akasha (signwriter labels), Mukta (body).
- **Portal**: tokens in `app/styles/portal/tokens.css` as RGB triplets (`--surface`, `--ink`, `--brand`, `--ed-accent`...) used through classes like `bg-surface-raised`, `text-ink`, `border-hairline`. Light = cream paper; dark = night indigo with marigold. Indian folk-art patterns (gamosa, mekhela, alpana, kolam, jaali, Warli, Madhubani...) are in `components/portal/patterns/`; each member's region has its own tradition via `getRegionArt(region)`.

Rules that came from real feedback (follow them):

1. **Restraint.** Flat cards by default; soft shadow only for floating layers; no hard offset "3D" shadows on everyday elements. One strong pattern moment per screen at most. No eyebrow labels (small uppercase tags above titles).
2. **Exact radii.** Nested radius = outer radius minus padding (16px card with 8px padding → 8px rows). Keep a small set: 6, 8, 12, 16px, full.
3. **Motion is quiet.** Transform and opacity only, under ~300ms for routine UI. Nothing animates constantly. Calendars have no animation at all. Always respect `prefers-reduced-motion`.
4. **Simple flows.** One obvious primary action per screen; forms pre-filled; no extra confirmation steps; popups only where unavoidable (inline expanding forms preferred).
5. **Phones first.** No horizontal scroll at 375px; tap targets at least 44px; primary actions in thumb reach.
6. **Performance.** Heavy pieces load lazily (`components/portal/fx/lazy.tsx`); import animated icons per file; no per-row motion in long lists.
7. **Copy.** Sentence case, plain verbs ("Register", "Send report"), no jargon, errors say what to do next.

## 7. Working conventions

- Run `npm run typecheck` after changes; run `npm run build` before shipping anything large.
- Don't add npm dependencies unless there is no reasonable alternative.
- Keep data logic, permissions and Firestore paths intact when restyling; reuse helpers in `lib/`.
- Test portal changes in demo mode; check 375px and desktop widths.
- Don't write test data into the live Firebase or Supabase.
- Comments explain *why*, in plain language, matching the existing style.
- **Where things go.** Library code lives in a topic folder under `lib/` (never loose in `lib/`); a hook lives next to the topic it serves (no top-level `hooks/`). Import with the `@/` alias; relative imports only within one folder. No new barrel `index.ts` files (only `components/portal/fx` and `components/portal/patterns` keep theirs).
- **File size.** Keep a file to about 350 lines with one job. When a component grows past that, turn `Foo.tsx` into a kebab-case folder (`foo/`) holding `Foo.tsx` (the composition), sub-components, `useSomething.ts` hooks, and `utils.ts` / `types.ts` / `constants.ts` as needed (see `components/portal/admin/event-form/`). Route files in `app/` stay thin: they keep route settings (`dynamic`, `metadata`) and render one component from `components/`.
- **Styles.** Public-site CSS goes in `app/styles/site/`, portal CSS in the matching `app/styles/portal/` file; `globals.css` only holds the Tailwind setup and imports. Delete a class when its last user goes.

## 8. Known gaps and next steps

- Admin screens (Sign-ups table, Announcements, Community pages, Numbers, Contributors) still use the older layouts with the new tokens; event status is shown in plain words via `lib/portal/eventStatus.ts`.
- Link reports have no list screen yet (super admins see them as notifications only); regular admins are not notified.
- Event results are free text; the leaderboard matches them to registrations and flags what it cannot match. Picking winners from the registration list would make it exact.
- Recurring Google Calendar events (RRULE) show only their first date.
- The live `iitm_links` table still contains some outdated entries that need editing in the portal.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
