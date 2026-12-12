'use client';

import { useMemo, useState } from 'react';
import type { FieldConfig } from '@/lib/portal/contentFields';
import type { ContentRow } from '@/lib/portal/contentClient';
import { FIRST_TENURE } from '@/lib/council/council';
import { nextTenure, tenureOfRow } from './utils';

/**
 * The council is kept year by year: the editor shows one year's council at
 * a time (the newest first), and new members join the year in view.
 */
export function useCouncilYears(isCouncil: boolean, rows: ContentRow[]) {
  const [picked, setPicked] = useState<string | null>(null);
  const [extraYear, setExtraYear] = useState<string | null>(null);
  const years = useMemo(() => {
    if (!isCouncil) return [];
    const set = new Set(rows.map(tenureOfRow));
    if (extraYear) set.add(extraYear);
    return Array.from(set).sort().reverse();
  }, [isCouncil, rows, extraYear]);
  const year = picked ?? years[0] ?? FIRST_TENURE;
  const showAll = picked === 'all';

  function pickYear(value: string) {
    if (value === '__next__') {
      const next = nextTenure(years[0] ?? FIRST_TENURE);
      setExtraYear(next);
      setPicked(next);
    } else {
      setPicked(value);
    }
  }

  return { years, year, showAll, extraYear, pickYear };
}

export type CouncilYears = ReturnType<typeof useCouncilYears>;

/**
 * The council-year choices for the form's year field, or undefined for any
 * other field.
 */
export function useTenureField(isCouncil: boolean, years: string[], formTenure: unknown) {
  // The years a council member can be put in: every year already on record,
  // plus the next one, so a new council can be started from the form too.
  const tenureOptions = useMemo(() => {
    if (!isCouncil) return [];
    const set = new Set(years.length ? years : [FIRST_TENURE]);
    set.add(nextTenure(Array.from(set).sort().reverse()[0]));
    const current = String(formTenure ?? '').trim();
    if (current) set.add(current);
    return Array.from(set).sort().reverse();
  }, [isCouncil, years, formTenure]);
  return (f: FieldConfig) => (isCouncil && f.name === 'tenure' ? { options: tenureOptions, existing: years } : undefined);
}

export type TenureFor = ReturnType<typeof useTenureField>;
