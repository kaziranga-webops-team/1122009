# Kaziranga Portal — Redesign Strategy & Structure

Status: plan of record for phase 1 (portal). Written 29 Nov 2026.

## 1. What the portal is for

Kaziranga House members are IIT Madras BS students spread across India. They rarely meet; the portal is
where the house happens. Its single job:

> **"Show me what's on for me, get me in, and make me feel part of the house."**

### Jobs to be done
| Who | Main job | Today's pain (from the current build) |
|---|---|---|
| Member | Find an event worth joining and register in under a minute | Home mixes 9 blocks of equal weight (member card, next up, shortcuts, RC, events, organiser panel, announcements, meetups, results, "where things are"); the one thing to do next doesn't stand out |
| Member | Know where I stand: registered? team complete? submission due? | Registrations live on a separate page with no "needs action" signal on Home |
| Member | Feel belonging: my region, my RC, the house's wins | Region shows only as a text field; no house standing at all |
| Member | Stay informed without checking daily | Bell opens a plain panel; announcements are a block far down Home |
| Organiser | Create an event, watch sign-ups, publish results | Organise tools are mixed into the member Home; mobile hides them in a "More" sheet |
| Super admin | Manage people, access and the public site | Fine as hubs; needs the same visual system |

### Outcomes and metrics (HEART)
- **North star:** share of members who register for at least one event per term (also what drives the region leaderboard).
- **Adoption:** first registration within 7 days of first sign-in.
- **Task success:** registration completion rate and median time from opening an event to confirmed (target < 60s).
- **Happiness:** short reaction prompt after the registration ticket.
These need light instrumentation (event logs) — proposed for a later step, not in this pass.

## 2. Structure (information architecture)

Two spaces, one shell. Members only ever see **Member**. Organisers get a second space; it never clutters Home.

```
MEMBER                         ORGANISE (organisers+)            HOUSE (super admin)
  Home                           Events  (create / edit)           People & roles
  Events  (browse + register)    Registrations                     Access list
  My tickets  (registrations,    Announcements                     Past members
     teams, submissions)         Community pages                   Activity log
  House cup  (region             Insights (admins)                 Website content
     leaderboard + results)
Account (avatar menu): Profile · Member pass · Theme · View as (super admin) · Go to website · Sign out
Bell: notification stack.   ⌘K: search & jump anywhere.
```
Changes from today: "My registrations" → **My tickets** (matches the ticket metaphor and the receipt the member tears at registration). **House cup** is new (leaderboard + results, which were buried at the bottom of Home). "Shortcuts" and "Where things are" blocks are removed: they duplicated navigation (Hick's law).

## 3. Shell by screen size

### Desktop ≥ 1024px
```
┌────────────┬──────────────────────────────────────────────────────┐
│ ◉ KAZIRANGA│  Page title / breadcrumb      [ ⌘K Search… ]   🔔  ⌇ │  ← top bar: flat, no shadow
│   HOUSE    ├──────────────────────────────────────────────────────┤     ⌇ = pull-cord theme switch
│▒▒ gamosa ▒▒│  ╔══ page header band (the one pattern moment) ═══╗  │
│ MEMBER     │  ╚════════════════════════════════════════════════╝  │
│ ⌂ Home     │                                                      │
│ ◷ Events   │   content, 12-col grid, max 1200px                   │
│ ▭ Tickets  │                                                      │
│ ♛ House cup│                                                      │
│ ── ✿ ──    │                                                      │
│ ORGANISE   │                                                      │
│ …          │                                                      │
│            │                                                      │
│ [◠ avatar ]│  ← member pass: jharokha-framed photo, name, region; │
│  Kartik ▾  │     opens the account menu (Profile, Theme, Sign out)│
└────────────┴──────────────────────────────────────────────────────┘
```
- Sidebar 248px, collapses to a 72px icon rail; its inner edge is a woven gamosa/mekhela band (the shell's signature trim).
- Profile photo lives at the **foot of the sidebar** on desktop (Slack/Linear/Notion convention — Jakob's law), so the top bar is left for page-level things.
- "View as" role switcher moves out of the top bar into the account menu.

### Tablet 768–1023px
Icon rail (72px) + top bar; avatar moves to top-right of the top bar.

### Phone < 768px
```
┌──────────────────────────────┐
│ ◉ Events           🔍  🔔 (◠)│  ← seal + page title; search, bell, avatar
├──────────────────────────────┤
│ header band (shorter)        │
│ content, single column       │
│                              │
├──────────────────────────────┤
│  ⌂     ◷      ▭      ♛    ⚒  │  ← bottom tabs in the thumb zone (Fitts)
│ Home Events Tickets Cup Organise (organisers only; opens a sheet)
└──────────────────────────────┘
```
- 4 tabs for members, 5 for organisers. Tap targets ≥ 48px. Active tab gets a painted underline, not a pill.
- Sheets (organise, account) slide up from the bottom; nothing important hides behind a hamburger.

## 4. Home, reordered by priority

1. **Greeting band** in the member's region art ("Namaskar, Kartik · Mumbai") with the **Next up ticket** — the only element with the signature offset-print shadow (Von Restorff).
2. **Needs you**: pending team invites, submissions due, registrations closing in 48h. Hidden when empty.
3. **Open for registration**: up to 6 events, horizontal on phone, grid on desktop; "All events" link.
4. **House cup** snippet: your region's rank, points to the next place, mini podium → House cup page.
5. **Notice board**: announcements.
6. **Your region**: RC contact and recent meetups.
Organisers see one compact "Your work" card linking to Organise instead of the full panel on Home.

## 5. Visual system: "Every region, painted"

**Signature:** each member's region has its own folk-art tradition, and the portal paints itself in it.
The house's Assamese weave (gamosa / mekhela border) is the constant frame; the region art is the personal layer.

| Region | Tradition | Where it shows |
|---|---|---|
| (House) Assam | Gamosa weave, mekhela border, xorai, japi, rhino | Sidebar band, modals' top edge, house seal, loading |
| Mumbai | Warli (white line figures on red-ochre) | Greeting band, leaderboard row, member pass |
| Patna | Madhubani (double-line, cross-hatched fish/peacock) | same |
| Chennai | Kolam (dot grid with continuous loops) | same |
| Kolkata | Alpana / Kantha | same |
| Lucknow | Chikankari | same |
| Chandigarh | Phulkari | same |
| Hyderabad | Kalamkari / Bidri | same |
| Bengaluru | Kasuti / Mysore | same |
| Delhi | Mughal jaali | same |
| Other | Rajasthani Mandana / Bandhani | same |
(Final mapping and motif drawings come from the pattern research in progress.)

**Restraint rules:** one strong pattern moment per screen (the header band); quiet trims elsewhere; flat
cards by default; soft shadows only for floating layers; the offset-print shadow on at most two elements per
screen. Patterns are decorative only (aria-hidden), drawn as SVG/CSS, never behind body text.

**Type:** Yatra One for page titles only; Mukta for reading; Akasha for labels, numerals, tabs.
**Motion:** delight is spent on the peak moments: the registration ticket tear, the House cup podium rising,
the first-login welcome. Routine UI responds in under 100ms with short transform/opacity transitions.

## 6. Performance budget
Transform/opacity animation only; patterns as CSS data-URI backgrounds; heavy effects (ticket, page flip,
pull cord, member pass tilt, command palette) loaded on demand; icons imported per file; no layout shift;
lists over 30 rows have no per-row animation.

## 7. Phase 2 (website), after sign-off
Homepage "momentum rail" for cards, website-wide responsive audit at 375 / 768 / 1280, and bringing the
region-art system to the public pages.
