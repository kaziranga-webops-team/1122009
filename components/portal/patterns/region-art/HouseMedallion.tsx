import type { FC } from 'react';
import { KZ } from '@/components/portal/patterns/palette';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';
import { px, py, ring } from './utils';

/* ─── The house: a japi seen from above ─── */
export const HouseMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill={KZ.goldSoft} stroke={KZ.brass} strokeWidth={1} />
    <circle cx="50" cy="50" r="44" fill={KZ.red} />
    <path
      d={ring(18)
        .map((a) => `M${px(44, a - 7)} ${py(44, a - 7)}L${px(36.5, a)} ${py(36.5, a)}L${px(44, a + 7)} ${py(44, a + 7)}Z`)
        .join('')}
      fill={KZ.ink}
    />
    <path
      d={ring(18, 10)
        .map((a) => `M${px(36.5, a - 3)} ${py(36.5, a - 3)}L${px(42, a)} ${py(42, a)}L${px(36.5, a + 3)} ${py(36.5, a + 3)}Z`)
        .join('')}
      fill={KZ.forest}
    />
    <circle cx="50" cy="50" r="36" fill={KZ.goldSoft} />
    <circle cx="50" cy="50" r="31" fill="none" stroke={KZ.brass} strokeWidth={1} strokeDasharray="2 2" />
    <circle cx="50" cy="50" r="25" fill="none" stroke={KZ.brass} strokeWidth={1} strokeDasharray="2 2" />
    <circle cx="50" cy="50" r="18" fill={KZ.red} />
    <path
      d={ring(12)
        .map((a) => `M${px(18, a - 9)} ${py(18, a - 9)}L${px(11, a)} ${py(11, a)}L${px(18, a + 9)} ${py(18, a + 9)}Z`)
        .join('')}
      fill={KZ.marigold}
    />
    <circle cx="50" cy="50" r="5.5" fill={KZ.red} stroke={KZ.ink} strokeWidth={1} />
  </Roundel>
);
