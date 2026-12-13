'use client';

import { useEffect, useState } from 'react';
import { fetchCouncil, type CouncilRow } from '@/lib/content/api';
import { tenureOf } from '@/lib/council/council';

/** Their seat on the council, if they have one: it decides the card's design. */
export function useCouncilSeat(userEmail: string | undefined) {
  const [seat, setSeat] = useState<CouncilRow | null>(null);
  useEffect(() => {
    const email = userEmail?.trim().toLowerCase();
    if (!email) return;
    fetchCouncil()
      .then((rows) => {
        const mine = rows.filter((r) => String(r.Email || '').trim().toLowerCase() === email);
        mine.sort((a, b) => tenureOf(b).localeCompare(tenureOf(a)));
        setSeat(mine[0] ?? null);
      })
      .catch(() => {});
  }, [userEmail]);
  return seat;
}
