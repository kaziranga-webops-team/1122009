import { feed } from "@/lib/content/lastGood";
import { getAcademicDates } from "@/lib/content/server";

export const revalidate = 300;

/** The academic calendar. */
export const GET = feed(getAcademicDates);
