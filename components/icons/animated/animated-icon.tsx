'use client';

import * as React from 'react';
import type { IconProps } from './icon';
import { ArrowDown as L_ArrowDown } from './arrow-down';
import { ArrowLeft as L_ArrowLeft } from './arrow-left';
import { ArrowRight as L_ArrowRight } from './arrow-right';
import { ArrowUpDown as L_ArrowUpDown } from './arrow-up-down';
import { ArrowUp as L_ArrowUp } from './arrow-up';
import { BellOff as L_BellOff } from './bell-off';
import { BellRing as L_BellRing } from './bell-ring';
import { Bell as L_Bell } from './bell';
import { BookOpen as L_BookOpen } from './book-open';
import { Bot as L_Bot } from './bot';
import { CalendarCheck as L_CalendarCheck } from './calendar-check';
import { CalendarClock as L_CalendarClock } from './calendar-clock';
import { CalendarDays as L_CalendarDays } from './calendar-days';
import { CalendarPlus as L_CalendarPlus } from './calendar-plus';
import { Calendar as L_Calendar } from './calendar';
import { Camera as L_Camera } from './camera';
import { CheckCheck as L_CheckCheck } from './check-check';
import { Check as L_Check } from './check';
import { ChevronDown as L_ChevronDown } from './chevron-down';
import { ChevronLeft as L_ChevronLeft } from './chevron-left';
import { ChevronRight as L_ChevronRight } from './chevron-right';
import { ChevronUpDown as L_ChevronUpDown } from './chevron-up-down';
import { ChevronUp as L_ChevronUp } from './chevron-up';
import { CircleAlert as L_CircleAlert } from './circle-alert';
import { CircleCheckBig as L_CircleCheckBig } from './circle-check-big';
import { CircleCheck as L_CircleCheck } from './circle-check';
import { CirclePlus as L_CirclePlus } from './circle-plus';
import { CircleQuestionMark as L_CircleQuestionMark } from './circle-question-mark';
import { CircleX as L_CircleX } from './circle-x';
import { ClipboardCheck as L_ClipboardCheck } from './clipboard-check';
import { ClipboardList as L_ClipboardList } from './clipboard-list';
import { Clock as L_Clock } from './clock';
import { CloudUpload as L_CloudUpload } from './cloud-upload';
import { Compass as L_Compass } from './compass';
import { Copy as L_Copy } from './copy';
import { Crown as L_Crown } from './crown';
import { Download as L_Download } from './download';
import { ExternalLink as L_ExternalLink } from './external-link';
import { Eye as L_Eye } from './eye';
import { FileText as L_FileText } from './file-text';
import { FolderOpen as L_FolderOpen } from './folder-open';
import { Folder as L_Folder } from './folder';
import { Gift as L_Gift } from './gift';
import { Globe as L_Globe } from './globe';
import { GraduationCap as L_GraduationCap } from './graduation-cap';
import { Heart as L_Heart } from './heart';
import { Hourglass as L_Hourglass } from './hourglass';
import { House as L_House } from './house';
import { Image as L_Image } from './image';
import { Info as L_Info } from './info';
import { KeyRound as L_KeyRound } from './key-round';
import { Layers as L_Layers } from './layers';
import { LayoutDashboard as L_LayoutDashboard } from './layout-dashboard';
import { Link2 as L_Link2 } from './link-2';
import { Link as L_Link } from './link';
import { List as L_List } from './list';
import { LoaderCircle as L_LoaderCircle } from './loader-circle';
import { Loader as L_Loader } from './loader';
import { Lock as L_Lock } from './lock';
import { LogIn as L_LogIn } from './log-in';
import { LogOut as L_LogOut } from './log-out';
import { Mail as L_Mail } from './mail';
import { MapPin as L_MapPin } from './map-pin';
import { Megaphone as L_Megaphone } from './megaphone';
import { Menu as L_Menu } from './menu';
import { MessageCircle as L_MessageCircle } from './message-circle';
import { Mic as L_Mic } from './mic';
import { Moon as L_Moon } from './moon';
import { Music as L_Music } from './music';
import { Palette as L_Palette } from './palette';
import { PanelLeftClose as L_PanelLeftClose } from './panel-left-close';
import { PanelLeftOpen as L_PanelLeftOpen } from './panel-left-open';
import { PanelRight as L_PanelRight } from './panel-right';
import { PartyPopper as L_PartyPopper } from './party-popper';
import { PencilLine as L_PencilLine } from './pencil-line';
import { Pencil as L_Pencil } from './pencil';
import { Phone as L_Phone } from './phone';
import { PinOff as L_PinOff } from './pin-off';
import { Pin as L_Pin } from './pin';
import { Play as L_Play } from './play';
import { Plus as L_Plus } from './plus';
import { RefreshCw as L_RefreshCw } from './refresh-cw';
import { Rocket as L_Rocket } from './rocket';
import { RotateCcw as L_RotateCcw } from './rotate-ccw';
import { Search as L_Search } from './search';
import { Send as L_Send } from './send';
import { Settings as L_Settings } from './settings';
import { Share2 as L_Share2 } from './share-2';
import { ShieldCheck as L_ShieldCheck } from './shield-check';
import { SlidersHorizontal as L_SlidersHorizontal } from './sliders-horizontal';
import { Sparkles as L_Sparkles } from './sparkles';
import { Star as L_Star } from './star';
import { Sun as L_Sun } from './sun';
import { Trash2 as L_Trash2 } from './trash-2';
import { Trash as L_Trash } from './trash';
import { TrendingUp as L_TrendingUp } from './trending-up';
import { TriangleAlert as L_TriangleAlert } from './triangle-alert';
import { Trophy as L_Trophy } from './trophy';
import { Undo2 as L_Undo2 } from './undo-2';
import { Upload as L_Upload } from './upload';
import { UserCog as L_UserCog } from './user-cog';
import { UserRound as L_UserRound } from './user-round';
import { User as L_User } from './user';
import { UsersRound as L_UsersRound } from './users-round';
import { Users as L_Users } from './users';
import { X as L_X } from './x';
import { ArrowRight01 as H_ArrowRight01 } from './huge/arrow-right-01';
import { CalendarCheck as H_CalendarCheck } from './huge/calendar-check';
import { CalendarPlus as H_CalendarPlus } from './huge/calendar-plus';
import { Calendar as H_Calendar } from './huge/calendar';
import { Cancel01 as H_Cancel01 } from './huge/cancel-01';
import { CheckmarkCircle02 as H_CheckmarkCircle02 } from './huge/checkmark-circle-02';
import { Crown as H_Crown } from './huge/crown';
import { Favourite as H_Favourite } from './huge/favourite';
import { Gift as H_Gift } from './huge/gift';
import { Home03 as H_Home03 } from './huge/home-03';
import { Loading03 as H_Loading03 } from './huge/loading-03';
import { Location01 as H_Location01 } from './huge/location-01';
import { Login01 as H_Login01 } from './huge/login-01';
import { Logout01 as H_Logout01 } from './huge/logout-01';
import { Mail01 as H_Mail01 } from './huge/mail-01';
import { Megaphone as H_Megaphone } from './huge/megaphone';
import { Notification01 as H_Notification01 } from './huge/notification-01';
import { PartyPopper as H_PartyPopper } from './huge/party-popper';
import { Rocket01 as H_Rocket01 } from './huge/rocket-01';
import { Search01 as H_Search01 } from './huge/search-01';
import { Sent as H_Sent } from './huge/sent';
import { Settings02 as H_Settings02 } from './huge/settings-02';
import { Sparkles as H_Sparkles } from './huge/sparkles';
import { Star as H_Star } from './huge/star';
import { Trophy as H_Trophy } from './huge/trophy';
import { User as H_User } from './huge/user';
import { Users as H_Users } from './huge/users';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyIcon = React.ComponentType<IconProps<any>>;

const registry = {
  'arrow-down': L_ArrowDown,
  'arrow-left': L_ArrowLeft,
  'arrow-right': L_ArrowRight,
  'arrow-up-down': L_ArrowUpDown,
  'arrow-up': L_ArrowUp,
  'bell-off': L_BellOff,
  'bell-ring': L_BellRing,
  'bell': L_Bell,
  'book-open': L_BookOpen,
  'bot': L_Bot,
  'calendar-check': L_CalendarCheck,
  'calendar-clock': L_CalendarClock,
  'calendar-days': L_CalendarDays,
  'calendar-plus': L_CalendarPlus,
  'calendar': L_Calendar,
  'camera': L_Camera,
  'check-check': L_CheckCheck,
  'check': L_Check,
  'chevron-down': L_ChevronDown,
  'chevron-left': L_ChevronLeft,
  'chevron-right': L_ChevronRight,
  'chevron-up-down': L_ChevronUpDown,
  'chevron-up': L_ChevronUp,
  'circle-alert': L_CircleAlert,
  'circle-check-big': L_CircleCheckBig,
  'circle-check': L_CircleCheck,
  'circle-plus': L_CirclePlus,
  'circle-question-mark': L_CircleQuestionMark,
  'circle-x': L_CircleX,
  'clipboard-check': L_ClipboardCheck,
  'clipboard-list': L_ClipboardList,
  'clock': L_Clock,
  'cloud-upload': L_CloudUpload,
  'compass': L_Compass,
  'copy': L_Copy,
  'crown': L_Crown,
  'download': L_Download,
  'external-link': L_ExternalLink,
  'eye': L_Eye,
  'file-text': L_FileText,
  'folder-open': L_FolderOpen,
  'folder': L_Folder,
  'gift': L_Gift,
  'globe': L_Globe,
  'graduation-cap': L_GraduationCap,
  'heart': L_Heart,
  'hourglass': L_Hourglass,
  'house': L_House,
  'image': L_Image,
  'info': L_Info,
  'key-round': L_KeyRound,
  'layers': L_Layers,
  'layout-dashboard': L_LayoutDashboard,
  'link-2': L_Link2,
  'link': L_Link,
  'list': L_List,
  'loader-circle': L_LoaderCircle,
  'loader': L_Loader,
  'lock': L_Lock,
  'log-in': L_LogIn,
  'log-out': L_LogOut,
  'mail': L_Mail,
  'map-pin': L_MapPin,
  'megaphone': L_Megaphone,
  'menu': L_Menu,
  'message-circle': L_MessageCircle,
  'mic': L_Mic,
  'moon': L_Moon,
  'music': L_Music,
  'palette': L_Palette,
  'panel-left-close': L_PanelLeftClose,
  'panel-left-open': L_PanelLeftOpen,
  'panel-right': L_PanelRight,
  'party-popper': L_PartyPopper,
  'pencil-line': L_PencilLine,
  'pencil': L_Pencil,
  'phone': L_Phone,
  'pin-off': L_PinOff,
  'pin': L_Pin,
  'play': L_Play,
  'plus': L_Plus,
  'refresh-cw': L_RefreshCw,
  'rocket': L_Rocket,
  'rotate-ccw': L_RotateCcw,
  'search': L_Search,
  'send': L_Send,
  'settings': L_Settings,
  'share-2': L_Share2,
  'shield-check': L_ShieldCheck,
  'sliders-horizontal': L_SlidersHorizontal,
  'sparkles': L_Sparkles,
  'star': L_Star,
  'sun': L_Sun,
  'trash-2': L_Trash2,
  'trash': L_Trash,
  'trending-up': L_TrendingUp,
  'triangle-alert': L_TriangleAlert,
  'trophy': L_Trophy,
  'undo-2': L_Undo2,
  'upload': L_Upload,
  'user-cog': L_UserCog,
  'user-round': L_UserRound,
  'user': L_User,
  'users-round': L_UsersRound,
  'users': L_Users,
  'x': L_X,
  'huge-arrow-right-01': H_ArrowRight01,
  'huge-calendar-check': H_CalendarCheck,
  'huge-calendar-plus': H_CalendarPlus,
  'huge-calendar': H_Calendar,
  'huge-cancel-01': H_Cancel01,
  'huge-checkmark-circle-02': H_CheckmarkCircle02,
  'huge-crown': H_Crown,
  'huge-favourite': H_Favourite,
  'huge-gift': H_Gift,
  'huge-home-03': H_Home03,
  'huge-loading-03': H_Loading03,
  'huge-location-01': H_Location01,
  'huge-login-01': H_Login01,
  'huge-logout-01': H_Logout01,
  'huge-mail-01': H_Mail01,
  'huge-megaphone': H_Megaphone,
  'huge-notification-01': H_Notification01,
  'huge-party-popper': H_PartyPopper,
  'huge-rocket-01': H_Rocket01,
  'huge-search-01': H_Search01,
  'huge-sent': H_Sent,
  'huge-settings-02': H_Settings02,
  'huge-sparkles': H_Sparkles,
  'huge-star': H_Star,
  'huge-trophy': H_Trophy,
  'huge-user': H_User,
  'huge-users': H_Users,
  'alert-triangle': L_TriangleAlert,
  'alert-circle': L_CircleAlert,
  'loader-2': L_LoaderCircle,
  'home': L_House,
  'check-circle': L_CircleCheck,
  'x-circle': L_CircleX,
  'edit': L_Pencil,
  'filter': L_SlidersHorizontal,
} satisfies Record<string, AnyIcon>;

type AnimatedIconName = keyof typeof registry;
const animatedIconNames = Object.keys(registry) as AnimatedIconName[];

type AnimatedIconProps = Omit<IconProps<string>, 'name'> & { name: AnimatedIconName };

/** <AnimatedIcon name="bell" size={18} animateOnHover /> - lookup by kebab-case lucide name ('huge-notification-01' for hugeicons). */
function AnimatedIcon({ name, ...props }: AnimatedIconProps) {
  const Cmp = (registry as Record<string, AnyIcon>)[name as string];
  if (!Cmp) return null;
  return <Cmp {...props} />;
}

export { AnimatedIcon, animatedIconNames, type AnimatedIconName, type AnimatedIconProps };
