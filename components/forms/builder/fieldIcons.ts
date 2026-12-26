import { Heading, ShieldCheck, AlignLeft, AtSign, Calendar, CheckSquare, ChevronDownSquare, CircleDot, Gauge, Hash, Link2, Phone, Star, StickyNote, ToggleLeft, Type, type LucideIcon } from 'lucide-react';
import type { FieldType } from '@/lib/forms/types';

/** One icon per kind of question, the same in the menu, the list and the responses. */
export const FIELD_ICONS: Record<FieldType, LucideIcon> = {
  short: Type,
  long: AlignLeft,
  email: AtSign,
  phone: Phone,
  number: Hash,
  choice: CircleDot,
  multi: CheckSquare,
  dropdown: ChevronDownSquare,
  yesno: ToggleLeft,
  rating: Star,
  scale: Gauge,
  date: Calendar,
  link: Link2,
  consent: ShieldCheck,
  section: Heading,
  statement: StickyNote,
};

/** The kinds in three families, each with its own colour, so the menu and the list are quick to scan. */
export const FIELD_GROUPS: { title: string; tint: string; types: FieldType[] }[] = [
  { title: 'They type it', tint: 'bg-signal-info/12 text-signal-info', types: ['short', 'long', 'email', 'phone', 'number', 'date', 'link'] },
  { title: 'They pick it', tint: 'bg-signal-warn/15 text-signal-warn', types: ['choice', 'multi', 'dropdown', 'yesno', 'rating', 'scale'] },
  { title: 'Around the questions', tint: 'bg-signal-live/12 text-signal-live', types: ['section', 'statement', 'consent'] },
];

export const fieldTint = (type: FieldType) => FIELD_GROUPS.find((g) => g.types.includes(type))?.tint ?? '';
