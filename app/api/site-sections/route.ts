import { feed } from "@/lib/content/lastGood";
import { getSiteSections } from "@/lib/content/server";

export const revalidate = 300;

/** The sections switched on and off in the portal. Until this loads, everything shows. */
export const GET = feed(getSiteSections);
