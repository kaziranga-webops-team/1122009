import { BookOpen, Crown, HeartHandshake, Landmark, MapPin, Medal, Tv, Users } from "lucide-react";
import { FaDiscord, FaInstagram, FaLinkedinIn, FaWhatsapp, FaYoutube } from "react-icons/fa";
import type { NavItem } from "./types";

export const LINK_ICONS: Record<string, typeof BookOpen> = { "/study": BookOpen, "/iitm": Landmark, "/council": Crown, "/contributors": HeartHandshake, "/achievers": Medal, "/meetups": MapPin, "/communities": Users, "/tak": Tv };

/** The house's WhatsApp sign-up form — the one CTA that repeats across the site. */
export const JOIN_URL = "https://forms.gle/Ac5Zxwn21cRMeEcy8";

/**
 * The house's Discord invite. Empty while the server is being set up: the
 * menu and the footer then show Discord as "coming soon" (not a link). Paste the
 * invite link here when it is ready and it becomes a link everywhere it is shown.
 */
export const DISCORD_URL = "";

// The pages members use most stay one click away; the rest of the house sits
// in one short menu. Six items in the bar instead of eight, so the house's
// name fits beside them at a laptop's normal zoom.
export const NAV: NavItem[] = [
  { label: "Study zone", href: "/study" },
  { label: "IITM corner", href: "/iitm" },
  { label: "Events", href: "/events" },
  { label: "Council", href: "/council" },
  { label: "Meetups", href: "/meetups" },
  {
    label: "The house",
    id: "house",
    links: [
      { label: "Internal communities", href: "/communities", line: "Code, chess, music, debate and more." },
      { label: "Kaziranga Tak", href: "/tak", line: "The house news show and meme wall." },
      { label: "Contributors", href: "/contributors", line: "Members who help from outside the council." },
      { label: "Achievers", href: "/achievers", line: "Our winners at Paradox, Margazhi and Savan." },
    ],
  },
];

export const SOCIALS = [
  { Icon: FaInstagram, href: "https://www.instagram.com/kaziranga_iitm/", label: "Instagram" },
  { Icon: FaWhatsapp, href: JOIN_URL, label: "WhatsApp" },
  { Icon: FaYoutube, href: "http://www.youtube.com/@KazirangaHouse", label: "YouTube" },
  { Icon: FaLinkedinIn, href: "https://www.linkedin.com/company/kaziranga-iitm", label: "LinkedIn" },
  // Shown as "soon" until DISCORD_URL is filled in.
  { Icon: FaDiscord, href: DISCORD_URL, label: "Discord" },
];

export const SOFT = [0.22, 1, 0.36, 1] as const;
export const CURTAIN = [0.76, 0, 0.24, 1] as const;
