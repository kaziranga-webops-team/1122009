# Portal FX kit

KokonutUI interactions (MIT), re-built for the portal with `framer-motion` and dressed in Kaziranga House ornament: gamosa and mekhela weaves, alpana and kolam floor art, jaali lattice, jharokha arches, postmarks, rubber stamps, railway tickets and the bahi-khata ledger.

Rules the whole kit follows:
- Only `transform` and `opacity` animate. Nothing loops forever except the slow rangoli on the receipt's "You're in!" screen, which is a peak moment.
- Every piece respects `prefers-reduced-motion`: it renders the final state, or cross-fades.
- Elevation: things that float (toasts, the notification stack, popovers, the palette) use `SOFT_SHADOW`. The offset-print shadow (`PRINT_SHADOW`) is a signature, used only on the receipt ticket, the member pass and a `signature` ParticleButton. Keep it to one or two per screen.
- Animated icons are imported from their own files (`@/components/icons/animated/bell`), never from the barrel.
- Spot motifs (Japi, Dhol, Rhino) come from `@/components/portal/patterns/SpotMotifs`.

```ts
import { NotificationStackPopover, BellButton, SwipeTabs } from '@/components/portal/fx';
import { LazyRegistrationReceipt, LazyPageFlip, LazyPullCordThemeToggle, LazyAccountCard } from '@/components/portal/fx/lazy';
```

## Heavy pieces: load them lazily

`RegistrationReceipt`, `PageFlip`, `PullCordThemeToggle` and `AccountCard` are **not** exported as values from `index.ts`, only their types. Use the `next/dynamic` wrappers in `lazy.tsx` (`ssr: false`, with placeholders that reserve the space), or call `dynamic(() => import('@/components/portal/fx/registration-receipt/RegistrationReceipt'))` yourself.

---

## Notifications: `notification-stack/`

Each notice is an inland-letter or telegram chit. It has a gamosa weave down the left edge, a perforated tone stamp with an animated icon and a postmark cancellation over it, an Akasha label line (`DONE · KAZIRANGA POST · 5m`), the message in Mukta, a faint jaali watermark, and a red lac dot when unread. The stack shows the newest card in front with two peeking behind. It fans out on hover or keyboard focus. You can swipe or flick a card sideways to dismiss it (an axis lock and a velocity threshold tell a swipe from a scroll), or press Delete when the card has focus. On touch, a first tap on a collapsed stack pins it open.

| Export | Props | Where |
|---|---|---|
| `NotificationStackPopover` | `notifications: NotificationItem[]`, `open`, `onClose`, `onDismiss(id)` (mark read), `onOpen(item)` (navigate + mark read; closes itself when the item has `linkUrl`), `onMarkAllRead?`, `onSeeAll?`, `anchorRef?` (the bell: clicks on it are not "outside", and focus returns to it), `show?: 'unread' \| 'all'` (default unread), `max?` (8), `renderActions?(item)` (e.g. accept/decline for TEAM_INVITE), `className?` (positioning) | **The bell.** It replaces the dropdown panel in `components/portal/notifications/NotificationBell.tsx`. It has no panel chrome: the chits float under the bell, with a "Mark all read" chip and a red "See all" chip beneath. With nothing unread it shows one "All caught up" chit (japi hat on a rangoli). Escape or an outside click closes it. Tab is trapped inside. It opens collapsed, and focus lands on the popover root, not on a card. |
| `NotificationStackCard` | `items: StackNotice[]`, `onDismiss?`, `onOpen?`, `expanded?`, `emptyTitle?`, `emptyDescription?`, `emptyFooter?`, `label?`, `className?` | A dashboard "Latest letters" block, or any in-page stack |
| `NotificationStack` | `notices`, `onDismiss`, `onActiveChange?`, `anchor?: 'top' \| 'bottom'` | Used by `ToastProvider`; you don't need it directly |
| `NoticeChit`, `CaughtUpChit` | presentational | Custom layouts |
| `noticeFromNotification(n)`, `toneForNotificationType(type)`, `relativeTime(t)` | helpers | |
| `SwipeStack` | the gesture engine (generic `items` + `renderItem`) | Other swipeable stacks |

`StackNotice = { id, title, description?, tone?: 'success'|'error'|'warning'|'info', label?, time?, unread?, actions? }`

Bell wiring (shell agent), with Jakob's law in mind: the bell stays top-right and opens in place.
```tsx
const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
const bellRef = useRef<HTMLButtonElement>(null);
const [open, setOpen] = useState(false);
const router = useRouter();

<div className="relative">
  <BellButton ref={bellRef} count={unreadCount} active={open} onClick={() => setOpen(o => !o)} />
  <NotificationStackPopover
    anchorRef={bellRef}
    open={open}
    onClose={() => setOpen(false)}
    notifications={notifications}
    onDismiss={(id) => markAsRead(id)}
    onOpen={(n) => { markAsRead(n.id); if (n.linkUrl) router.push(n.linkUrl); }}
    onMarkAllRead={markAllAsRead}
    onSeeAll={() => router.push('/dashboard/notifications')}
  />
</div>
```

### Toasts: `components/portal/ui/Toast.tsx`
The API is unchanged: `useToast()` gives `{ toast, success, error, dismiss }`, and tones are success, error, warning and info. Toasts now render as the chit stack. They sit at the bottom on phones, above the bottom nav (`4.5rem + safe-area`), and top-right from `sm` up. Hovering, focusing or dragging the stack pauses every timer, and the remaining time resumes afterwards. Errors last 7s and others 5s. At most 5 toasts are kept.

## `RegistrationReceipt` (peak moment, lazy, `registration-receipt/`)

```ts
{ open: boolean; event: { name; date; venue; category? }; member: { name; email; region? };
  team?: { name; members: string[] }; registrationId: string; onDone: () => void }
```
A railway-ticket receipt feeds out of a brass booking-office slot. The ticket has a mekhela band, gamosa side weaves, Akasha and mono lines, a barcode seeded from the id, and the signature offset shadow. An **ADMIT ONE · KAZIRANGA** rubber stamp thumps on. The member then tears off the counterfoil: drag it down, click it, or press Enter or Space. The perforation gives hole by hole, then the stub falls in marigold and gamosa-red paper bits. Last comes "You're in!" (bihu dhol and japi) with a Done button, which calls `onDone`. A **Skip** button and Escape jump to the end; Escape on the end screen calls `onDone`. The page scroll is locked while it is open. It renders through a portal at `z-[120]`. Reduced motion shows the final ticket and Done straight away.
Where: the event registration success, which replaces the success toast or modal. It is the peak-end moment.

## `TearButton` + `useTear`
`TearButton { label, description?, stubLabel?='Tear', confirmedLabel?='Done', confirmedDescription?, icon?, tone?: 'red'|'forest'|'ink'|'marigold', onConfirm?, resetAfter?(ms), disabled?, ariaLabel?, className? }`
A ticket-shaped confirm control. You tear the stub off to the right, by dragging, clicking or pressing Enter. Use it for deliberate but non-destructive confirmations such as "Withdraw registration" or "Submit final entry".
`useTear({ axis, distance, disabled, onTorn })` gives `{ progress (MotionValue), tearing, torn, tear(), reset(), bind }`. `raggedEdge(side)` returns a torn-edge `clip-path`.

## `PullCordThemeToggle` (lazy)
`{ cordLength?=34, className? }`. A brass bell-pull with a silk tassel and a clay diya, hanging from the top bar. Pull it down and release past 26px to toggle; a click, Enter or Space gives it a tug. The diya is lit in dark mode. It uses the same mechanism as `layout/ThemeToggle.tsx`: the `dark` class on `<html>`, `THEME_STORAGE_KEY`, a view transition, and a MutationObserver that keeps it in sync with the command palette. It has `aria-pressed` and a 44px target.
Where: the top bar, in place of `ThemeToggle` on `sm+`. Position it so the cord starts at the bar's top edge, e.g. `absolute top-0 right-28`. On phones keep the plain `ThemeToggle`.

## `SwipeTabs`
`{ items: { id, label, icon?, badge?, disabled? }[], value, onChange, panels?: Record<id, ReactNode>, renderPanel?(id), label?, fill?, className?, panelClassName? }`
A hand-painted signboard: an ink border, a dashed brass pinstripe, and a red brush-stroke indicator that slides with `layoutId`. Badges are tiny postage stamps. The tabs are a proper `tablist` with roving tabindex: arrow keys, Home and End. Swiping sideways on the board or the panel moves to the next or previous tab. Panels slide in from the side you swiped towards.
Where: My events (Upcoming / Past / Teams), the admin event editor sections, results tabs.

## `PageFlip` (lazy)
`{ pages: ReactNode[], page?, defaultPage?, onPageChange?, blessing?='॥ शुभ लाभ ॥' (null hides), label?, pageClassName?='min-h-[22rem]', className? }`
A bahi-khata ledger: red cloth binding with a tied marigold cord, cream pages with red double margin rules, and the blessing at the head of page 1. Pages turn around the spine in 3D. You can turn them with the brass buttons, by swiping, or with ← → while it has focus.
Where: event rules or handbook, a "house diary" or announcements archive, onboarding pages.

## `AccountCard` (lazy, `account-card/`)
`{ user: { name, email?, role, region?, rcRegion?, level?, programme?, createdAt?, avatarUrl?, uid? }, flippable?=true, tilt?=true, links?: { label, href?, onClick?, icon?, danger? }[], footer?, signature?=true, className? }`
This is the Kaziranga House member pass. The front is forest green with a mekhela band and jaali. It shows the initials (or the photo) in a brass jharokha window, the name in Yatra One, a role rubber stamp (`ROLE_STAMP`), and the region, level and member-since date, plus a KH-number. The back is cream paper with a QR-style grid, email, programme, an "if found" line, and a faint rangoli. The card tilts towards the mouse and flips on click, Enter or Space. A "Flip pass" button sits under it. `links` renders an account menu under the pass, which gives the profile-dropdown pattern.
Where: the profile page hero, and the avatar menu popover (`links`: Profile, Settings, Sign out). Because it carries the signature shadow, it should be the one featured item on that screen.

## Buttons: `buttons/`, `BellButton.tsx`, `CommandButton.tsx`
These are painted signboards with cut corners, Akasha capitals and an inner pinstripe. Tones: `red | forest | ink | marigold`.

| Export | Props | Where |
|---|---|---|
| `HoldButton` | `children, onConfirm, holdingLabel?, confirmedLabel?, duration?=1200, tone?='red', icon?, disabled?, resetAfter?=1800` | Destructive actions (delete event, revoke access). Works with pointer and Space/Enter hold. It sits away from primary buttons (Fitts's law). |
| `SlideToConfirm` | `onConfirm, label?, confirmedLabel?, tone?='forest', disabled?, resetAfter?` | Heavy one-way actions (publish results, close registrations). Enter confirms, ←/→ step. |
| `SaveButton` | `onSave?: () => Promise`, or controlled `status?: 'idle'\|'saving'\|'saved'\|'error'`, labels, `tone?`, plus button props | Forms (profile, event editor). Shows a "SAVED" stamp thump. |
| `UndoButton` | `onUndo, onExpire?, duration?=5000, label?, message?` | After optimistic deletes. A kolam ring of 12 dots counts down; the countdown pauses on hover or focus. |
| `ParticleButton` | button props + `tone?, icon?, petals?=true, signature?, size?: 'md'\|'lg'` | The **Register** CTA, with a marigold petal burst. Pass `signature` on the one primary CTA of the screen (Von Restorff). |
| `BellButton` (forwardRef) | `count?, active?, label?, size?` + button props | The top bar bell. It rings when `count` rises, and the count sits on a red lac seal. |
| `CommandButton` | `label?, compact?` | The top bar search. It dispatches `window` `'open-command-palette'` (AppShell already listens) and shows ⌘K or Ctrl K keycaps. `compact` gives a 44px icon button for phones. `openCommandPalette()` is exported too. |

## `ScrollIndex`
`{ sections: { id, label }[], offset?=96, mobileThread?=true, label?, className? }`
On `lg+` it shows a kolam-dot thread on the right edge. The current section's bead blooms into a marigold; hovering or focusing the rail shows every label, and clicking a bead jumps to that section. Below `lg` it shows a thin gamosa-red reading-progress thread under the top bar. It uses a passive scroll listener throttled with rAF.
Where: long pages such as event detail, admin event editor, rules, and the IITM corner.

## Command palette pieces: `CommandPalettePieces.tsx`
These are presentational, for `components/portal/layout/command-palette/CommandPalette.tsx` (owned by the shell agent; this kit does not edit it). The palette keeps its own state and keys.
```tsx
<PaletteFrame>                                   {/* gamosa head band, soft shadow, alpana corner */}
  <PaletteSearchRow icon={<Search size={20}/>}><input ref={inputRef} className="w-full bg-transparent text-ink placeholder:text-ink-faint focus:outline-none" .../></PaletteSearchRow>
  <PaletteList ref={listRef}>
    <PaletteSectionHeader>Navigation</PaletteSectionHeader>
    <PaletteResultRow selected={i===sel} icon={<Icon className="h-4 w-4"/>} label={cmd.label} hint={cmd.hint} category={cmd.category}
      onClick={cmd.onSelect} onMouseEnter={() => setSel(i)} />
    <PaletteEmpty query={query} />                {/* rhino + "Nothing on this line" */}
  </PaletteList>
  <PaletteFooter />                              {/* ↑↓ navigate · ↵ select · esc close */}
</PaletteFrame>
```
The kit also exports `Keycap`, `KeyCombo` and `useModKey()` ('⌘' or 'Ctrl'). The selected row is a solid gamosa-red ground with a marigold tick and no transition, so keyboard movement feels instant (Doherty threshold).

## Ornament: `ornament/` and shared helpers: `shared.tsx`
One file per piece in `ornament/`: `WeaveBand { kind: 'gamosa'|'mekhela'|'truck', thickness, vertical }` and `weaveStyle()` (`WeaveBand.tsx`), `AlpanaCorner { corner, size }`, `RangoliMedallion { size, petals, mono, spin }`, `JaaliOverlay { opacity, size, dots }`, `JharokhaFrame { size, children }`, `KolamRule`, `Diya { lit }`, `Tassel`, `PaperBurst { burstKey, petals, count, spread }`, `Rivets`. `BUTTON_TONE` and the weave tiles are in `ornament/constants.ts`; `svgUrl()` is in `ornament/utils.ts`.
`shared.tsx`: `KZ` palette vars, `TONE`, `ToneStamp`, `RubberStamp`, `SOFT_SHADOW`, `PRINT_SHADOW`, `SIGN/DISPLAY/BODY/MONO` type classes, `cutCorners()`, `STAMP_MASK`, `useReducedMotionFlag`, `useMediaQuery`, `haptic`.
These are kept local so the kit does not depend on another agent's build order. They map one-for-one onto `components/portal/patterns` (`GamosaBorder` / `MekhelaBand` / `TruckArtBorder`, `AlpanaCorner`, `RangoliMedallion`, `JaaliLattice`, `JharokhaFrame`, `Diya`) if anyone wants to unify them later.
