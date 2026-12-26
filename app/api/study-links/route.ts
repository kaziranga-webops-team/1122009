import { feed } from "@/lib/content/lastGood";
import { getStudyLinks } from "@/lib/content/server";

export const revalidate = 300;

export const GET = feed(getStudyLinks);
