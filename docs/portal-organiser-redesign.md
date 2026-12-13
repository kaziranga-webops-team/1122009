# Portal: floating phone nav and the organiser's desk

A short plan for the December 2026 portal pass (branch `portal-redesign`, off `main`).

## What was wrong (walkthrough of organiser jobs, phone, from Home)

| Job | Before | After |
|---|---|---|
| See who signed up for one event | Organise → Registrations → Filters → festival → event (5 taps, and you must remember the festival) | Home "Needs you" row, or the event's Sign-ups button: its own page (1–2) |
| Export that list | the above, then Export (6) | the above, then Export (2–3) |
| Add results after an event | Organise → Manage events → scroll festival groups → Add results (3–4; nothing says results are due) | Home "Needs you": "Add results" (1) |
| Publish a draft | Organise → Manage events → find it → Edit (3–4) | Home "Needs you": "Finish and publish" (1) |
| Post an announcement | Organise → Announcements (2) | + → Announcement (2), from any screen |
| Edit my community page (head) | Organise → Community pages → pick community (2–3) | Organise → community page, already picked (2) |
| Create an event | Organise → New event (2) | + → Event (2), from any screen |

Also: the organiser summary on Home sat below the member card, Next up, the RC card and the event carousel, and its numbers linked nowhere. Demo mode had no Admin, RC or Community head account (the "Admin" button signed in as a super admin), so none of this could be checked.

## Principles used (and only these)

1. **Fitts's law and the thumb zone.** Phone navigation is a pale floating tab bar (iOS 26 / Material 3 Expressive shape) with Home in the middle, where the thumb rests; 44px+ targets, one obvious active item, safe-area aware, never over content. Above its right end, a + button (Material 3 Expressive's FAB menu) lists only what the role may add: event, announcement, people, meetup, contributor or website session.
2. **Cut navigational excise.** Every common organiser job starts from where they land. Home carries a "Needs you" queue that links straight to the exact screen, with the event already chosen (`/admin/registrations?event=…`, `/admin/events/…/results`).
3. **Recognition over recall.** Event rows show their sign-up count and a Registrations button; deep links carry context, so nobody re-finds the event in a filter.
4. **Serial position.** For organisers the desk comes first on Home (it is what they came to do); the member blocks follow.
5. **Hick's law and no repeats.** Five tabs at most; five add options at most; adding things lives only on the + (and the desktop sidebar), so Home never repeats it.
6. **One page per event (borrowed from Luma's "Manage event").** `/admin/events/[id]`: details, actions, numbers and the sign-up list with export, so nobody re-finds an event in a filter.

Dropped on purpose: hide-on-scroll for the bar (motion for little gain; padding solves overlap), a separate organiser dashboard route (Home already is the landing page), gamified progress.

## Visual rules kept

Radii come from one scale, exactly: 16px cards and the bar; inside 4px padding 12px; inside 8px padding 8px; small tiles 6px. The + is a 16px rounded square, like every card.


Flat cards; soft shadow only on the island and sheets; no eyebrow labels; plain controls; motion is transform/opacity under 300ms and off under reduced motion.
