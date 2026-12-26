import { feed } from "@/lib/content/lastGood";
import { getCouncil } from "@/lib/content/server";

export const revalidate = 300;

/**
 * The council as the public site sees it, phone numbers included: members
 * reach their regional coordinator or community head straight from the site.
 * Leave a member's phone empty in the editor to keep it off the site.
 */
export const GET = feed(getCouncil);
