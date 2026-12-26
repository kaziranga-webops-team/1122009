import { feed } from "@/lib/content/lastGood";
import { getCourseChannels } from "@/lib/content/server";

export const revalidate = 300;

/** While this cannot be read, the site uses the links built into the code. */
export const GET = feed(getCourseChannels);
