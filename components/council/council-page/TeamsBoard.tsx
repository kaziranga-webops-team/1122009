"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { inksOf } from "@/components/council/council-page/constants";
import PortraitCard from "@/components/council/council-page/PortraitCard";
import TeamHeads, { onlyHeads } from "@/components/council/council-page/TeamHeads";
import type { Team } from "@/components/council/council-page/types";
import { isTeamHead } from "@/lib/council/council";

/**
 * The teams, one at a time: every team is a tag in its own colour, all of them
 * in sight, and a tap opens that team's people under the row. Whoever heads
 * the team comes first, larger.
 *
 * Early in a year a team may have only its head: then there is nothing to open,
 * and all the heads stand together instead.
 */
export default function TeamsBoard({ teams }: { teams: Team[] }) {
  return onlyHeads(teams) ? <TeamHeads teams={teams} /> : <TeamTabs teams={teams} />;
}

function TeamTabs({ teams }: { teams: Team[] }) {
  const reduce = useReducedMotion();
  const [picked, setPicked] = useState(teams[0].name);
  const tags = useRef<(HTMLButtonElement | null)[]>([]);
  // Another year may not have the team that was open.
  const at = Math.max(0, teams.findIndex((t) => t.name === picked));
  const team = teams[at];
  const heads = team.people.filter((p) => isTeamHead(p.role));
  const others = team.people.filter((p) => !heads.includes(p));

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: teams.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = (to + teams.length) % teams.length;
    setPicked(teams[i].name);
    tags.current[i]?.focus();
  };
  /** Fetch a team's photos as the pointer reaches its tag, so they are there on the tap. */
  const warm = (t: Team) => t.people.forEach((p) => p.image && (new Image().src = p.image));

  return (
    <div>
      <div role="tablist" aria-label="Teams" onKeyDown={onKeyDown} className="flex flex-wrap gap-3">
        {teams.map((t, i) => {
          const c = inksOf(t.name);
          const on = i === at;
          return (
            <button
              key={t.name}
              ref={(el) => {
                tags.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`team-tag-${i}`}
              aria-selected={on}
              aria-controls="team-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => setPicked(t.name)}
              onPointerEnter={() => warm(t)}
              className={`kz-focus kz-sign inline-flex min-h-11 items-center gap-2 px-3.5 text-[0.78rem] uppercase tracking-[0.1em] transition-shadow duration-200 ${
                on ? "shadow-[0_0_0_2.5px_#2343b8,0_0_0_5.5px_#f5e9cf]" : "shadow-[0_0_0_1.5px_rgba(245,233,207,0.45)] hover:shadow-[0_0_0_2.5px_#f5e9cf]"
              }`}
              style={{ background: c.bg, color: c.ink }}
            >
              {t.name}
              <span aria-label={`${t.people.length} people`} className="opacity-80">
                {t.people.length}
              </span>
            </button>
          );
        })}
      </div>

      <motion.div
        key={team.name}
        id="team-panel"
        role="tabpanel"
        aria-labelledby={`team-tag-${at}`}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        className={`mt-7 ${heads.length ? "grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)] lg:items-start" : ""}`}
      >
        {heads.length > 0 && (
          <ul className="grid gap-4 sm:gap-5">
            {heads.map((p) => (
              <li key={p.id}>
                <PortraitCard opens={false} p={p} role={`${team.name} team head`} size="lg" />
              </li>
            ))}
          </ul>
        )}
        {others.length > 0 && (
          <ul className={`grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 ${heads.length ? "" : "lg:grid-cols-4 2xl:grid-cols-5"}`}>
            {others.map((p) => (
              <li key={p.id}>
                <PortraitCard opens={false} p={p} size="sm" />
              </li>
            ))}
          </ul>
        )}
      </motion.div>
    </div>
  );
}
