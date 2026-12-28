import type { TicketStock } from "@/components/kz/TicketCard";
import { toTime, type EventItem } from "@/lib/events/events";
import type { Tab } from "@/components/events/events-page/types";

export const inTab = (e: EventItem, t: Tab) =>
  t === "all" || (t === "aarohan" && e.category.startsWith("arohan")) || (t === "communities" && e.category === "community") || e.category === t;

/** Who an event belongs to: a community slug, or the raw organiser name. */
export const organiserKey = (e: EventItem) => e.community?.slug ?? e.organiser ?? "";

export const stockFor = (e: EventItem): TicketStock =>
  e.category === "guest-sessions" ? "marigold" : e.category === "curiosity-hour" ? "pink" : e.category === "community" ? "mint" : "sky";

/** Newest first; events without a date go to the end. */
export const newestFirst = (a: EventItem, b: EventItem) => (toTime(b.date) || -Infinity) - (toTime(a.date) || -Infinity);
