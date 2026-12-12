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
export {
  NoticeChit,
  NotificationStack,
  NotificationStackCard,
  NotificationStackPopover,
  CaughtUpChit,
  toneForNotificationType,
  noticeFromNotification,
  relativeTime,
  type StackNotice,
  type NoticeChitProps,
  type NotificationStackProps,
  type NotificationStackCardProps,
  type NotificationStackPopoverProps,
} from './NotificationStack';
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
export {
  WeaveBand,
  weaveStyle,
  AlpanaCorner,
  RangoliMedallion,
  JaaliOverlay,
  JharokhaFrame,
  KolamRule,
  Diya,
  Tassel,
  PaperBurst,
  Rivets,
  BUTTON_TONE,
  svgUrl,
  type WeaveKind,
  type FxButtonTone,
} from './ornament';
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
export type { RegistrationReceiptProps } from './RegistrationReceipt';
export type { PageFlipProps } from './PageFlip';
export type { PullCordThemeToggleProps } from './PullCordThemeToggle';
export type { AccountCardProps, AccountCardUser, AccountLink } from './AccountCard';
