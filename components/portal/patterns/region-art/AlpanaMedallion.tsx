import type { FC } from 'react';
import { WHITE } from './constants';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';
import { petal, px, py, ring } from './utils';

/* ─── Alpana / Kantha · Kolkata ─── */
export const AlpanaMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill="#a3201d" />
    <circle cx="50" cy="50" r="45.5" fill="none" stroke={WHITE} strokeWidth={1.2} strokeDasharray="3 2.4" />
    <g fill="none" stroke={WHITE} strokeWidth={1.4} strokeLinejoin="round">
      <circle cx="50" cy="50" r="39" />
      {ring(8).map((a) => (
        <path key={a} transform={`rotate(${a} 50 50)`} d={petal(10, 36, 11)} />
      ))}
      {ring(8, 22.5).map((a) => (
        <path key={`c${a}`} transform={`rotate(${a} 50 50)`} d="M50 17Q53 20 50 23Q47 26 50 29" />
      ))}
      <circle cx="50" cy="50" r="9" />
    </g>
    <g fill={WHITE}>
      {ring(8).map((a) => (
        <path key={a} transform={`rotate(${a} 50 50)`} d={petal(10, 25, 4.5)} />
      ))}
      {ring(8, 22.5).map((a) => (
        <circle key={`d${a}`} cx={px(41.5, a)} cy={py(41.5, a)} r={1.2} />
      ))}
      <circle cx="50" cy="50" r="3.4" />
    </g>
  </Roundel>
);
