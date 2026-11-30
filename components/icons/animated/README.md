# Animated icons

Ported from [Animate UI](https://animate-ui.com/docs/icons) (MIT, github.com/imskyleen/animate-ui). Uses `framer-motion` (not `motion/react`). No extra deps.

```ts
import { Bell, ArrowRight, AnimateIcon, AnimatedIcon, HugeNotification01 } from '@/components/icons/animated';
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
  <Link href="/portal/events" className="flex items-center gap-2"><CalendarDays size={18}/> Events</Link>
</AnimateIcon>
```
Empty state, animate when scrolled into view / on mount:
```tsx
<Trophy size={48} animateOnView animateOnViewOnce />
<Sparkles size={32} animate />
```
Looping notification / loading:
```tsx
<BellRing size={20} animate={hasUnread} loop loopDelay={2000} />
<LoaderCircle size={20} animate loop />
```
Dynamic by name: `<AnimatedIcon name="bell" size={18} animateOnHover />`.

## Available (lucide, 106)
ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpDown, Bell, BellOff, BellRing, BookOpen, Bot, Calendar, CalendarCheck, CalendarClock, CalendarDays, CalendarPlus, Camera, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronUpDown, CircleAlert, CircleCheck, CircleCheckBig, CirclePlus, CircleQuestionMark, CircleX, ClipboardCheck, ClipboardList, Clock, CloudUpload, Compass, Copy, Crown, Download, ExternalLink, Eye, FileText, Folder, FolderOpen, Gift, Globe, GraduationCap, Heart, Hourglass, House, Image, Info, KeyRound, Layers, LayoutDashboard, Link, Link2, List, Loader, LoaderCircle, Lock, LogIn, LogOut, Mail, MapPin, Megaphone, Menu, MessageCircle, Mic, Moon, Music, Palette, PanelLeftClose, PanelLeftOpen, PanelRight, PartyPopper, Pencil, PencilLine, Phone, Pin, PinOff, Play, Plus, RefreshCw, Rocket, RotateCcw, Search, Send, Settings, Share2, ShieldCheck, SlidersHorizontal, Sparkles, Star, Sun, Trash, Trash2, TrendingUp, TriangleAlert, Trophy, Undo2, Upload, User, UserCog, UserRound, Users, UsersRound, X

Aliases: CheckCircle2->CircleCheck, CheckCircle->CircleCheck, AlertTriangle->TriangleAlert, AlertCircle->CircleAlert, Loader2->LoaderCircle, Home->House, Edit3->Pencil, Edit->Pencil, Edit2->Pencil, XCircle->CircleX, PlusCircle->CirclePlus, HelpCircle->CircleQuestionMark, CircleHelp->CircleQuestionMark, CheckCircle2Big->CircleCheckBig, Users2->UsersRound, UserCircle->UserRound, UserCircle2->UserRound, Share->Share2, Sliders->SlidersHorizontal, Filter->SlidersHorizontal, Undo->Undo2

## Available (hugeicons, prefix `Huge`, 27)
HugeArrowRight01, HugeCalendar, HugeCalendarCheck, HugeCalendarPlus, HugeCancel01, HugeCheckmarkCircle02, HugeCrown, HugeFavourite, HugeGift, HugeHome03, HugeLoading03, HugeLocation01, HugeLogin01, HugeLogout01, HugeMail01, HugeMegaphone, HugeNotification01, HugePartyPopper, HugeRocket01, HugeSearch01, HugeSent, HugeSettings02, HugeSparkles, HugeStar, HugeTrophy, HugeUser, HugeUsers

`<AnimatedIcon name=...>` uses kebab-case lucide names (plus aliases) and `huge-<name>` for hugeicons (see `animatedIconNames`).

## Not available as animated icons
Animate UI does not provide: `ticket`, `user-plus`, `user-check`, `shield` (only `ShieldCheck`), `layout-grid`, `filter` (use `SlidersHorizontal`, aliased as `Filter`). Keep using plain `lucide-react` for those, and for any other lucide icon not listed above.
