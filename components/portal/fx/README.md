# Portal FX kit

The portal's few interactive pieces, built with `framer-motion` (KokonutUI ideas, MIT) and dressed in the house's ornament. Import each from its own file.

Rules:
- Only `transform` and `opacity` animate, and nothing loops forever.
- Every piece respects `prefers-reduced-motion`.
- Things that float (toasts, popovers) use `SOFT_SHADOW`. `PRINT_SHADOW` is a signature, used on the member pass only.

| Piece | Where |
|---|---|
| `BellButton.tsx` | The bell in the top bar; rings when `count` rises. The list it opens is `components/portal/notifications/`. |
| `notification-stack/` (`NotificationStack`, `NoticeChit`) on `swipe-stack/SwipeStack` | Toasts. Use them through `useToast()` in `components/portal/ui/Toast.tsx`: `{ toast, success, error, dismiss }`. |
| `account-card/`, loaded with `LazyAccountCard` from `lazy.tsx` | The member pass on the profile page. |
| `ornament/Confetti.tsx` | Four seconds of marigold petals after a registration goes through; none under reduced motion. |
| `shared.tsx`, `ornament/` | Colours, tones and the woven edge the pieces above share. |
