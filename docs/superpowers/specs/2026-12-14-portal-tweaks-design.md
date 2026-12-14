# Portal tweaks from reference apps — design

## Intent

The user shared reference app screens (a creator dashboard, an event e-ticket
app, a "choose category" grid, the Google Pay UI kit). They are idea sources,
not a redesign: borrow a few ideas "here and there" so the portal feels more
polished, while everything that makes it Kaziranga stays.

## Goals

1. **Search you can see.** Like Google Pay's search bar: on phones the search
   becomes a real bar (today it is only an icon); on laptops the existing
   search box gets the same rounded bar shape. Both open the existing search
   (command palette). The photo stays where it is, top right.
2. **A warmer greeting.** Home's "Hello, name" becomes a time-of-day greeting
   with today's date under it, like "Good morning, Sofia / Today, March 27".
3. **Tickets, just for fun.** Each registration can be opened as an e-ticket:
   a single-screen-cinema ticket in the site's own ticket paper colours, with
   the tear line and notches the site already uses, a stub with the house seal
   and a booking number, the event's date stamp, time, place, team or
   category, and a barcode drawn from the registration's ID. It says it is a
   keepsake, not needed to get in.
4. **A Manage board of tiles.** Like the "choose category" grid: the phone's
   Manage sheet becomes groups of tiles, one tile per screen (each hub's tabs
   as their own tiles), so a super admin, admin or community head reaches any
   screen in one tap. The same board is a page at /admin for laptops, and the
   sidebar's "Manage" heading links to it.

## Non-goals

- No restyle of the portal to the references' neutral look; no new palette,
  fonts or card style.
- The phone tab bar stays exactly as it is (pill with text labels), and so
  does the phone's + button.
- No check-in or scanning: the ticket's barcode is decoration.
- No change to what each role can see or do.

## Anti-goals (failure even if it works)

- The Indian patterns, ticket stubs, stamps and colours "fade away".
- Ornament on controls (buttons, arrows stay plain).
- A small label above a title anywhere.
- Anything that works on phones but not laptops, or the reverse.

## Approaches considered

- **Tweak existing screens (chosen).** Change the top bar, greeting, add a
  ticket sheet to registrations, and turn the Manage sheet into tiles. Small,
  keeps everything the user likes, nothing else moves.
- **New portal shell from the references.** Rejected by the user: it would
  replace the cultural look and the labelled tab bar.
- **Separate role dashboards first.** Waits on the RC question; the tile board
  gives admins and heads their one-tap navigation now and can host role
  dashboards later.

## Decisions

- Tiles come from the existing navigation config (`navConfig.ts`): super
  admins get the five hubs as groups with every tab as a tile; other roles
  get their organise items and website item. One source, so the sidebar,
  board and sheet never disagree.
- The ticket opens in a sheet on phones and a centred dialog on laptops, from
  a "Your ticket" button on each active registration card.
- Booking number: the first 8 characters of the registration ID, upper case.
- Barcode: bars generated deterministically from the registration ID.

## Left to the builder

Exact spacing, icons per tile, and the greeting's hour boundaries
(morning before 12, afternoon before 17, evening after), checked at 375px,
768px and 1366px in demo mode for student, community head, admin and super
admin.
