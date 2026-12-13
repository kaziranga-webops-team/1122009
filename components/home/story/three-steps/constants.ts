import { CalendarHeart, MapPin, MessageCircle, type LucideIcon } from "lucide-react";
import { JOIN_URL } from "@/components/kz/header/constants";

export type Step = {
  title: string;
  text: string;
  cta: string;
  href: string;
  external: boolean;
  /** What waits behind the door at this step. */
  Icon: LucideIcon;
  /** How far the door has swung open, in degrees. */
  open: number;
};

export const STEPS: Step[] = [
  { title: "Say hi", text: "Fill the two-minute form and get added to the house WhatsApp groups.", cta: "Join the community", href: JOIN_URL, external: true, Icon: MessageCircle, open: 26 },
  { title: "Show up", text: "Find a meetup in your city: chai, treks and long conversations.", cta: "Find a meetup", href: "/meetups", external: false, Icon: MapPin, open: 52 },
  { title: "Jump in", text: "Catch a guest session, enter Aarohan, or help run the next event.", cta: "See events", href: "/events", external: false, Icon: CalendarHeart, open: 80 },
];
