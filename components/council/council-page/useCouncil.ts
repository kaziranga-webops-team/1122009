"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchCouncil, getCachedCouncil, type CouncilRow } from "@/lib/content/api";
import { TEAM_ORDER, tenures, type Tier } from "@/lib/council/council";
import type { Person } from "@/components/council/council-page/types";
import { councilOf, toPeople } from "@/components/council/council-page/utils";

/** The council sheet, loaded once, and the chosen year's council sorted into its tiers and teams. */
export function useCouncil(initial: CouncilRow[] = []) {
  const [rows, setRows] = useState<CouncilRow[]>(() => getCachedCouncil() || initial);
  const [loading, setLoading] = useState(rows.length === 0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchCouncil()
      .then((r) => alive && setRows(r))
      .catch(() => alive && setError(true))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const years = useMemo(() => tenures(rows), [rows]);
  const people = useMemo(() => toPeople(rows), [rows]);
  const [picked, setPicked] = useState<string | null>(null);
  const edition = picked ?? years[0] ?? "";
  const council = useMemo(() => councilOf(people, edition), [people, edition]);

  const byTier = useMemo(() => {
    const m: Record<Tier, Person[]> = { leadership: [], rc: [], heads: [], teams: [] };
    for (const p of council) m[p.tier].push(p);
    return m;
  }, [council]);

  const teams = useMemo(() => {
    const others = Array.from(new Set(byTier.teams.map((p) => p.team))).filter((t) => !TEAM_ORDER.includes(t));
    const names = [...TEAM_ORDER.slice(0, -1), ...others, ...TEAM_ORDER.slice(-1)];
    return names.map((t) => ({ name: t, people: byTier.teams.filter((p) => p.team === t) })).filter((t) => t.people.length);
  }, [byTier.teams]);

  return { rows, loading, error, years, people, setPicked, edition, council, byTier, teams };
}
