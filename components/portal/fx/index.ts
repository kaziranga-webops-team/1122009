/**
 * Portal FX kit — KokonutUI interactions dressed in Kaziranga House ornament.
 * See README.md in this folder for props, usage and where each belongs.
 *
 * Heavy / rare pieces (RegistrationReceipt, PageFlip, PullCordThemeToggle,
 * AccountCard) are NOT re-exported as values here, so importing this barrel
 * never pulls them in. Use the lazy wrappers from './lazy' (or next/dynamic on
 * their own files). Their types are exported below.
 */

/* notifications */
export { NoticeChit, type NoticeChitProps } from './notification-stack/NoticeChit';
export { NotificationStack, type NotificationStackProps } from './notification-stack/NotificationStack';
export { NotificationStackCard, type NotificationStackCardProps } from './notification-stack/NotificationStackCard';
export {
  NotificationStackPopover,
  type NotificationStackPopoverProps,
} from './notification-stack/NotificationStackPopover';
export { CaughtUpChit } from './notification-stack/CaughtUpChit';
export { toneForNotificationType, noticeFromNotification, relativeTime } from './notification-stack/utils';
export type { StackNotice } from './notification-stack/types';
export { SwipeStack } from './swipe-stack/SwipeStack';
export type { SwipeStackItem, SwipeStackProps, SwipeStackRenderState } from './swipe-stack/types';

/* tear */
export { TearButton, useTear, raggedEdge, type TearButtonProps, type UseTear, type UseTearOptions } from './TearButton';

/* navigation */
export { SwipeTabs, type SwipeTabItem, type SwipeTabsProps } from './SwipeTabs';
export { ScrollIndex, type ScrollIndexSection, type ScrollIndexProps } from './ScrollIndex';

/* buttons */
export { HoldButton, type HoldButtonProps } from './buttons/HoldButton';
export { SlideToConfirm, type SlideToConfirmProps } from './buttons/SlideToConfirm';
export { SaveButton, type SaveButtonProps, type SaveStatus } from './buttons/SaveButton';
export { UndoButton, type UndoButtonProps } from './buttons/UndoButton';
export { ParticleButton, type ParticleButtonProps } from './buttons/ParticleButton';
export { BellButton, type BellButtonProps } from './BellButton';
export { CommandButton, openCommandPalette, type CommandButtonProps } from './CommandButton';

/* command palette pieces */
export {
  Keycap,
  KeyCombo,
  useModKey,
  PaletteFrame,
  PaletteSearchRow,
  PaletteList,
  PaletteSectionHeader,
  PaletteResultRow,
  PaletteEmpty,
  PaletteFooter,
  type PaletteResultRowProps,
} from './CommandPalettePieces';

/* ornament + shared */
export { WeaveBand, weaveStyle } from './ornament/WeaveBand';
export { AlpanaCorner } from './ornament/AlpanaCorner';
export { RangoliMedallion } from './ornament/RangoliMedallion';
export { JaaliOverlay } from './ornament/JaaliOverlay';
export { JharokhaFrame } from './ornament/JharokhaFrame';
export { KolamRule } from './ornament/KolamRule';
export { Diya } from './ornament/Diya';
export { Tassel } from './ornament/Tassel';
export { PaperBurst } from './ornament/PaperBurst';
export { Rivets } from './ornament/Rivets';
export { BUTTON_TONE, type WeaveKind, type FxButtonTone } from './ornament/constants';
export { svgUrl } from './ornament/utils';
export {
  KZ,
  TONE,
  ToneStamp,
  RubberStamp,
  SOFT_SHADOW,
  PRINT_SHADOW,
  SIGN,
  DISPLAY,
  BODY,
  MONO,
  cutCorners,
  useReducedMotionFlag,
  useMediaQuery,
  type FxTone,
} from './shared';

/* heavy: types only (use ./lazy) */
export type { RegistrationReceiptProps } from './registration-receipt/types';
export type { PageFlipProps } from './PageFlip';
export type { PullCordThemeToggleProps } from './PullCordThemeToggle';
export type { AccountCardProps, AccountCardUser, AccountLink } from './account-card/types';
