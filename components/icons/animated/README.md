# Animated icons

Ported from [Animate UI](https://animate-ui.com/docs/icons) (MIT, github.com/imskyleen/animate-ui). Uses `framer-motion` (not `motion/react`). No extra deps.

Import each icon from its own file (keeps bundles small); `AnimateIcon` comes from `icon`:

```ts
import { Bell } from '@/components/icons/animated/bell';
import { AnimateIcon } from '@/components/icons/animated/icon';
```

Every icon accepts lucide-style props: `size` (default 24), `className`, `strokeWidth`, `absoluteStrokeWidth`, and defaults to `aria-hidden` (pass `aria-label` to expose it). It also accepts the animation props below.

## Animation props (on an icon, or on `<AnimateIcon>`)
`animate`, `animateOnHover`, `animateOnTap`, `animateOnView` (+ `animateOnViewOnce`, `animateOnViewMargin`), `animation` (variant name, e.g. `'default'`, `'path'`, `'path-loop'`), `loop`, `loopDelay` (ms), `delay` (ms), `speed`, `initialOnAnimateEnd`, `completeOnStop`, `persistOnAnimateEnd`.

## Parent hover
`<AnimateIcon>` provides context; every animated icon inside reacts to its triggers. Without `asChild` it renders a `<span>`; with `asChild` it merges onto its single child element (button, `<a>`, the child of `next/link`...).

```tsx
<AnimateIcon animateOnHover asChild>
  <button><Bell size={18} /> Notifications</button>
</AnimateIcon>
```
Touch pointers do not trigger hover.

## Reduced motion
Icons render their static frame and never animate when `prefers-reduced-motion: reduce` is set. Override with `<ReducedMotionContext value="never">`.

## Examples
Nav item hover:
```tsx
<AnimateIcon animateOnHover asChild>
  <Link href="/dashboard/notifications" className="flex items-center gap-2"><Bell size={18}/> Notifications</Link>
</AnimateIcon>
```
Loading:
```tsx
<LoaderCircle size={20} animate loop />
```

## Available (17)
ArrowRight, Bell, Check, CheckCheck, ChevronLeft, ChevronRight, CircleCheckBig, CircleX, Info, LoaderCircle, PartyPopper, RefreshCw, RotateCcw, Search, TriangleAlert, Undo2, plus `AnimateIcon` in `icon.tsx`.

Only the icons the app uses are kept. To add another, port it from Animate UI (https://animate-ui.com/docs/icons) into its own file here, following `bell.tsx`. For anything else use plain `lucide-react`.
