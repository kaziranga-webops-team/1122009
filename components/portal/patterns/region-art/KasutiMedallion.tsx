import type { FC } from 'react';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';
import { px, py, ring } from './utils';

/* ─── Kasuti · Bengaluru ─── */
export const KasutiMedallion: FC<MedallionProps> = (p) => {
  const zig = ring(40)
    .map((a, i) => `${px(i % 2 ? 46.5 : 42.5, a)} ${py(i % 2 ? 46.5 : 42.5, a)}`)
    .join('L');
  return (
    <Roundel {...p}>
      <circle cx="50" cy="50" r="49" fill="#1f1b2e" />
      <path d={`M${zig}Z`} fill="none" stroke="#f5e9cf" strokeWidth={1} />
      <g fill="none" strokeWidth={1.6} strokeDasharray="3.2 1.3" strokeLinejoin="miter">
        <rect x="27" y="27" width="46" height="46" stroke="#f08a24" />
        <rect x="27" y="27" width="46" height="46" stroke="#e04848" transform="rotate(45 50 50)" />
        <path d="M50 34V38H46V42H42V46H38V54H42V58H46V62H50V66M50 34V38H54V42H58V46H62V54H58V58H54V62H50V66" stroke="#5fbf7a" />
      </g>
      <path d="M46 46L54 54M54 46L46 54" stroke="#f5e9cf" strokeWidth={1.6} strokeLinecap="round" />
      <g fill="#f6b51e">
        {ring(8).map((a) => (
          <circle key={a} cx={px(34, a)} cy={py(34, a)} r={1.6} />
        ))}
      </g>
    </Roundel>
  );
};
