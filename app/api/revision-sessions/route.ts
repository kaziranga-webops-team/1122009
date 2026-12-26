import { feed } from "@/lib/content/lastGood";
import { getRevisionSessions } from "@/lib/content/server";

export const revalidate = 300;

export const GET = feed(getRevisionSessions);
