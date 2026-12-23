"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import {
  EXAM_KINDS,
  OFFICIAL_CALENDAR,
  countdown,
  daysBetween,
  forAudience,
  kindColour,
  showDay,
  todayInIndia,
  upcomingExams,
  useAcademicDates,
  type AcademicDate,
} from "@/lib/study/calendar";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const monthName = (y: number, m: number) =>
  new Date(Date.UTC(y, m, 1)).toLocaleDateString("en-IN", { timeZone: "UTC", month: "long", year: "numeric" });

/** "15 Nov" or, for a window, "19 – 20 Nov". */
function span(d: AcademicDate): string {
  const one = (s: string) =>
    new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))).toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });
  return d.ends_on && d.ends_on !== d.starts_on ? `${one(d.starts_on)} – ${one(d.ends_on)}` : one(d.starts_on);
}

/**
 * A small academic calendar for term students. Exams (quizzes, OPPEs, end
 * terms) are filled in their colour, and only exams show at first; with "All dates" on, results and
 * registration windows show as a quiet dot. Under the month, its dates as a
 * short list; tapping a day shows just that day.
 */
export default function AcademicCalendar({
  dates: given,
  highlight = EXAM_KINDS,
  defaultAll = false,
}: { dates?: AcademicDate[]; highlight?: string[]; defaultAll?: boolean } = {}) {
  // The Study zone reads its own table; the IITM corner passes in the Google Calendar's dates.
  const fetched = useAcademicDates();
  const dates = given ?? fetched;
  const isExam = (d: AcademicDate) => highlight.includes(d.kind);
  const today = todayInIndia();
  const [all, setAll] = useState(defaultAll);
  const [month, setMonth] = useState(() => ({ y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 }));
  const [picked, setPicked] = useState<string | null>(null);

  // The next exam, up to a term ahead: the reminder beside the month.
  const next = useMemo(() => upcomingExams(dates ?? [], 130)[0], [dates]);

  const shown = useMemo(
    () => (dates ?? []).filter((d) => forAudience(d, "Term students") && (all || isExam(d))),
    [dates, all]
  );

  // What each day shows: an exam fills the day; anything else is a dot.
  const byDay = useMemo(() => {
    const map = new Map<string, AcademicDate[]>();
    for (const d of shown) map.set(d.starts_on, [...(map.get(d.starts_on) ?? []), d]);
    return map;
  }, [shown]);

  const first = dayKey(month.y, month.m, 1);
  const daysInMonth = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
  const last = dayKey(month.y, month.m, daysInMonth);
  const lead = (new Date(Date.UTC(month.y, month.m, 1)).getUTCDay() + 6) % 7; // weeks start on Monday
  const cells = Array.from({ length: Math.ceil((lead + daysInMonth) / 7) * 7 }, (_, i) => i - lead + 1);

  const list = shown.filter((d) => {
    const end = d.ends_on || d.starts_on;
    return picked ? d.starts_on <= picked && end >= picked : d.starts_on <= last && end >= first;
  });

  const move = (by: number) => {
    setPicked(null);
    setMonth(({ y, m }) => {
      const t = new Date(Date.UTC(y, m + by, 1));
      return { y: t.getUTCFullYear(), m: t.getUTCMonth() };
    });
  };

  const empty = Boolean(dates && !dates.length);

  /** A date's day number and short month, for the agenda's date stamps. */
  const stamp = (iso: string) => {
    const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)));
    return { day: d.getUTCDate(), mon: d.toLocaleDateString("en-IN", { timeZone: "UTC", month: "short" }) };
  };
  const [monthWord, yearWord] = monthName(month.y, month.m).split(" ");

  return (
    <div
      id="calendar"
      aria-label="Academic calendar"
      role="region"
      className="grid scroll-mt-[calc(var(--kz-header-h)+1rem)] gap-6 rounded-[1.5rem] border border-[#1c130c]/10 bg-[#fffaf0] p-4 sm:p-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-10 lg:p-8"
    >
      <div className="min-w-0">
        {/* The month, its arrows, and exams only or every date */}
        <div className="flex items-center gap-2">
          <h3 className="min-w-0 flex-1 truncate" aria-live="polite">
            <span className="kz-serif text-[1.35rem] leading-none text-[#1c130c] sm:text-[1.5rem]">{monthWord}</span>{" "}
            <span className="text-[0.95rem] font-semibold text-[#5e4a35]/70">{yearWord}</span>
          </h3>
          <button type="button" onClick={() => move(-1)} aria-label="Previous month" className="kz-focus grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#1c130c]/12 text-[#1c130c] transition-colors hover:bg-[#1c130c] hover:text-[#f5e9cf]">
            <ChevronLeft size={17} />
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Next month" className="kz-focus grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#1c130c]/12 text-[#1c130c] transition-colors hover:bg-[#1c130c] hover:text-[#f5e9cf]">
            <ChevronRight size={17} />
          </button>
        </div>
        <div className="mt-3 inline-flex rounded-full border border-[#1c130c]/10 bg-[#f5e9cf] p-1 text-[0.8rem] font-semibold" role="group" aria-label="Which dates">
          {[
            { v: false, label: "Exams" },
            { v: true, label: "All dates" },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={all === o.v}
              onClick={() => {
                setAll(o.v);
                setPicked(null);
              }}
              className={`kz-focus h-8 whitespace-nowrap rounded-full px-3.5 transition-colors ${all === o.v ? "bg-[#1c130c] text-[#f5e9cf]" : "text-[#5e4a35] hover:text-[#1c130c]"}`}
            >
              {o.label}
            </button>
          ))}
        </div>

        {/* The month */}
        {!dates ? (
          // The month's exact shape, still blank, so nothing below it moves when the dates arrive.
          <div aria-hidden="true" className="mt-4 grid animate-pulse grid-cols-7 gap-1 text-center sm:gap-1.5">
            {WEEKDAYS.map((w, i) => (
              <span key={i} className="invisible pb-1 text-[0.7rem] font-bold">
                {w}
              </span>
            ))}
            {cells.map((n, i) => (
              <span key={i} className={`aspect-square w-full max-w-[2.75rem] justify-self-center rounded-xl lg:max-w-[3.4rem] ${n < 1 || n > daysInMonth ? "" : "bg-[#ebd9b2]/50"}`} />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-7 gap-1 text-center sm:gap-1.5">
            {WEEKDAYS.map((w, i) => (
              <span key={i} className={`pb-1 text-[0.7rem] font-bold uppercase tracking-wide ${i >= 5 ? "text-[#c8102e]/70" : "text-[#5e4a35]/70"}`}>
                {w}
              </span>
            ))}
            {cells.map((n, i) => {
              if (n < 1 || n > daysInMonth) return <span key={i} />;
              const key = dayKey(month.y, month.m, n);
              const items = byDay.get(key) ?? [];
              const exam = items.find(isExam);
              const fill = exam ? kindColour(exam.kind) : null;
              const selected = picked === key;
              const isToday = key === today;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPicked(selected ? null : key)}
                  aria-pressed={selected}
                  aria-current={isToday ? "date" : undefined}
                  aria-label={`${showDay(key, true)}${items.length ? `: ${items.map((x) => x.title).join(", ")}` : ""}`}
                  className={`kz-focus relative grid aspect-square w-full max-w-[2.75rem] place-items-center justify-self-center rounded-xl text-[0.85rem] lg:max-w-[3.4rem] lg:text-[0.95rem] tabular-nums transition-colors ${
                    fill ? "font-bold" : key < today ? "text-[#1c130c]/35" : "text-[#1c130c] hover:bg-[#f5e9cf]"
                  } ${isToday && !fill ? "bg-[#f5e9cf] font-bold" : ""} ${fill && key < today ? "opacity-45" : ""} ${
                    selected ? "ring-2 ring-[#f6b51e] ring-offset-2 ring-offset-[#fffaf0]" : isToday ? "ring-2 ring-[#c8102e] ring-offset-2 ring-offset-[#fffaf0]" : ""
                  }`}
                  style={fill ? { background: fill.bg, color: fill.ink } : undefined}
                >
                  {n}
                  {!exam && items.length > 0 && (
                    <span
                      className="absolute bottom-1 h-1 w-1 rounded-full"
                      style={{ background: items.some((x) => x.kind === "Deadline") ? "#e3a936" : "#0f5e48" }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* What the colours mean */}
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.76rem] font-semibold text-[#5e4a35]">
          {["Quiz", "OPPE", "End term"].map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-[4px]" style={{ background: kindColour(k).bg }} aria-hidden="true" />
              {k}
            </span>
          ))}
          {all && shown.some((d) => d.kind === "Deadline") && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e3a936]" aria-hidden="true" />
              Deadline
            </span>
          )}
          {all && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0f5e48]" aria-hidden="true" />
              Other dates
            </span>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col">
        {/* The reminder: how long until the next exam */}
        {next && (
          <div className="relative overflow-hidden rounded-2xl p-5 text-[#f5e9cf]" style={{ background: next.days <= 3 ? "#c8102e" : "#1c130c" }}>
            <span className="block text-[0.78rem] font-bold uppercase tracking-[0.14em] text-[#f6b51e]">{next.days <= 0 ? "Today" : "Next exam"}</span>
            <span className="mt-1 block truncate text-[1.15rem] font-bold">{next.title}</span>
            <span className="block text-[0.85rem] text-[#f5e9cf]/75">{showDay(next.starts_on, true)}</span>
            <span className="absolute right-5 top-1/2 -translate-y-1/2 text-right leading-none">
              <span className="kz-serif block text-[2.8rem] tabular-nums">{Math.max(next.days, 0)}</span>
              <span className="mt-1 block text-[0.7rem] font-bold uppercase tracking-wide text-[#f6b51e]">{next.days === 1 ? "day" : "days"}</span>
            </span>
          </div>
        )}

        {empty && (
          <p className="rounded-2xl bg-[#ebd9b2]/60 p-4 text-[0.9rem] text-[#5e4a35]">
            Quiz, OPPE and end-term dates will appear on the calendar here, with a countdown to the next one.
          </p>
        )}

        {/* The month's dates (or one day's), as an agenda */}
        {dates && !empty && (
          <div className={next ? "mt-5" : ""}>
            <p className="pb-2 text-[0.8rem] font-bold text-[#5e4a35]">{picked ? showDay(picked, true) : `In ${monthWord}`}</p>
            {list.length ? (
              <ul className="divide-y divide-[#1c130c]/[0.07]">
                {list.map((d) => {
                  const exam = isExam(d);
                  const left = daysBetween(today, d.starts_on);
                  const done = daysBetween(today, d.ends_on || d.starts_on) < 0;
                  const c = exam ? kindColour(d.kind) : null;
                  const st = stamp(d.starts_on);
                  return (
                    <li key={`${d.term}-${d.title}`} className={`flex items-center gap-3 py-2 ${done ? "opacity-45" : ""}`}>
                      <span
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-center leading-none"
                        style={c ? { background: c.bg, color: c.ink } : { background: "#f5e9cf", color: "#5e4a35" }}
                        aria-hidden="true"
                      >
                        <span>
                          <span className="block text-[1rem] font-bold tabular-nums">{st.day}</span>
                          <span className="mt-0.5 block text-[0.6rem] font-bold uppercase tracking-wide opacity-85">{st.mon}</span>
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-[0.9rem] ${exam ? "font-semibold text-[#1c130c]" : "text-[#5e4a35]"}`}>{d.title}</span>
                        <span className="block truncate text-[0.75rem] text-[#5e4a35]/80">
                          {d.kind}
                          {d.ends_on && d.ends_on !== d.starts_on ? ` · ${span(d)}` : ""}
                        </span>
                      </span>
                      {exam && !done && left >= 0 && (
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[0.72rem] font-bold ${left <= 3 ? "bg-[#c8102e] text-white" : "bg-[#1c130c]/[0.06] text-[#1c130c]"}`}>
                          {countdown(left)}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-2 text-[0.88rem] text-[#5e4a35]">{picked ? "Nothing on this day." : all ? "No dates this month." : "No exams this month."}</p>
            )}
          </div>
        )}

        <a
          href={OFFICIAL_CALENDAR}
          target="_blank"
          rel="noopener noreferrer"
          className="kz-focus group mt-auto inline-flex items-center gap-1 pt-4 text-[0.82rem] font-semibold text-[#0f5e48] hover:underline"
        >
          Official academic calendar <ExternalLink size={13} className="kz-whoosh" />
        </a>
      </div>
    </div>
  );
}
