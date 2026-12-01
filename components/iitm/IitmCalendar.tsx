"use client";

import AcademicCalendar from "@/components/study/hub/AcademicCalendar";

/**
 * The academic calendar on the IITM corner: the very same calendar as the
 * Study zone, fed by the same dates (the programme's Google Calendar plus any
 * added in the portal), so the two pages can never disagree.
 */
export default function IitmCalendar() {
  return <AcademicCalendar />;
}
