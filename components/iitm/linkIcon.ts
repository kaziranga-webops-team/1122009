import { BookOpenText, ChartColumn, GraduationCap, Map, PenLine, ScrollText, Target, type LucideIcon } from "lucide-react";

/** An official link's own icon, from what the link is, so it holds when the link changes term. */
export function linkIcon(title: string): LucideIcon {
  const t = title.toLowerCase();
  if (/student data|looker|data studio/.test(t)) return ChartColumn;
  if (/syllabus/.test(t)) return BookOpenText;
  if (/planner/.test(t)) return Map;
  if (/score/.test(t)) return Target;
  if (/oppe|exam/.test(t)) return PenLine;
  if (/portal|dashboard/.test(t)) return GraduationCap;
  return ScrollText;
}
