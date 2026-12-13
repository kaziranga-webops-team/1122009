'use client';

import { useMemo } from 'react';
import { hash } from './utils';

/** A 9x9 QR-ish grid with finder squares, seeded by the uid. */
export function QrGrid({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    let s = hash(seed) || 7;
    const out: boolean[] = [];
    for (let i = 0; i < 81; i++) {
      s = (s * 1103515245 + 12345) >>> 0;
      out.push(((s >> 8) & 3) === 0 || ((s >> 12) & 1) === 1);
    }
    return out;
  }, [seed]);
  const finder = (r: number, c: number) => (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
  return (
    <span aria-hidden="true" className="grid h-[72px] w-[72px] grid-cols-9 gap-[1px] bg-[var(--kz-cream,#f5e9cf)] p-1">
      {cells.map((on, i) => {
        const r = Math.floor(i / 9);
        const c = i % 9;
        const f = finder(r, c);
        const eye = f && r % 6 === 1 && c % 6 === 1;
        return (
          <span
            key={i}
            style={{ background: f || on ? 'var(--kz-ink,#1c130c)' : 'transparent', opacity: eye ? 0.55 : 1 }}
          />
        );
      })}
    </span>
  );
}
