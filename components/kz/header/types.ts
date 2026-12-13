import type { LucideIcon } from "lucide-react";

export type NavLink = { label: string; href: string; line?: string; /** A thin rule above this link, between two kinds of page. */ sep?: boolean };
export type NavItem = { label: string; href: string } | { label: string; id: string; links: NavLink[] };

/** The portal button: "My portal" when signed in, "Log in" otherwise. */
export type PortalLink = { href: string; label: string; Icon: LucideIcon };
