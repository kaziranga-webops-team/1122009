"use client";

import CardRail from "@/components/council/council-page/CardRail";
import PortraitCard from "@/components/council/council-page/PortraitCard";
import type { Team } from "@/components/council/council-page/types";
import { isTeamHead } from "@/lib/council/council";

/** Whether every team so far has nobody but its head. */
export const onlyHeads = (teams: Team[]) => teams.every((t) => t.people.every((p) => isTeamHead(p.role)));

/** Every team's head side by side, as plain photos. */
export default function TeamHeads({ teams }: { teams: Team[] }) {
  return (
    <CardRail label="Team heads" columns={4} tone="color">
      {teams.flatMap((t) =>
        t.people.map((p) => (
          <li key={p.id}>
            <PortraitCard opens={false} p={p} role={`${t.name} team head`} />
          </li>
        ))
      )}
    </CardRail>
  );
}
