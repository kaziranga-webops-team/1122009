# Portal website editor: full-window sheet

## Intent

The portal's website editor (Website and Study zone areas, `/admin/content/[resource]`,
`components/portal/admin/ContentManager.tsx`) shows each table as a sheet inside a
rounded box capped at `100vh - 13rem`, with its own scrollbars and gaps around it.
Admins want it to work like Google Sheets: the grid fills the window so the whole
screen is the working surface, easy to use now and as the tables grow.

## Goals

- On laptops and wider (the existing `wide` sheet view), the grid runs from just
  under the editor's toolbar to the bottom of the window, and from the sidebar's
  edge to the window's right edge. No box, no rounded corners, no side margins.
- Header row, first (name) column and the actions column stay pinned while the grid
  scrolls, as now.
- Scrolling happens in the grid, both ways, with its scrollbars at the window's
  edges (like Google Sheets). The page itself does not scroll on a sheet screen.
- Everything the sheet does today keeps working: inline editing, drag to reorder,
  sorting, filters, search, the left/right column arrows, add row.

## Non-goals

- Phones and narrow screens keep the card list as it is.
- No new spreadsheet features (cell-by-cell editing, formulas, column resizing,
  multi-select). Those can come later.
- No change to data, permissions or the API.

## Anti-goals

- The grid must never be taller than the window (that brings back two scrollbars).
- The title, area tabs and toolbar above the grid must stay visible and usable.

## Approaches

1. **Full-window sheet (chosen).** The grid fills the remaining window and scrolls
   inside itself, edges flush with the sidebar and window. Matches Google Sheets
   and keeps the header pinned even for wide tables.
2. Page-scroll sheet. The page scrolls; the header sticks under the top bar. Rejected:
   a table wider than the screen needs its own horizontal scroll, which stops a
   sticky header from following the page, so wide tables (Meetups, Study resources)
   would be cramped or cut off.

## Design

- The sheet's wrapper loses its border, radius and background box. On wide screens
  it breaks out of the main column: negative left/right margins equal to the gap
  between it and the sidebar's right edge / the window's right edge, measured from
  the page (so it stays right when the sidebar collapses or the window resizes).
- Its height is the window height minus its distance from the top of the window,
  re-measured on resize, sidebar collapse, toolbar wrap (ResizeObserver) and when the
  announcement bar's presence changes. The page's bottom padding is cancelled on
  sheet screens so the page does not scroll.
- A thin top border (hairline) separates the grid from the toolbar; the header row,
  first column and actions column keep their current sticky behaviour.
- The left/right column arrows stay, positioned against the new edges.

## Left to the builder

- Exact measuring hook (one small `useFullWindow` effect is enough).
- Whether the order note under the toolbar stays inline or becomes a tooltip, if
  it pushes the grid down too much.
