import type { FC } from 'react';
import { CK } from './constants';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';
import { px, py, ring } from './utils';

/* ─── Chikankari · Lucknow ─── */
export const ChikankariMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill="#dde8e1" />
    <g fill="#ffffff" stroke={CK} strokeWidth={0.6}>
      {ring(36).map((a) => (
        <circle key={a} cx={px(44, a)} cy={py(44, a)} r={1.3} />
      ))}
      {ring(8, 22.5).map((a) => (
        <ellipse key={`l${a}`} cx="50" cy="16" rx="2.6" ry="5" transform={`rotate(${a} 50 50)`} />
      ))}
      {ring(8).map((a) => (
        <ellipse key={`p${a}`} cx="50" cy="32" rx="7" ry="13" transform={`rotate(${a} 50 50)`} />
      ))}
    </g>
    <g fill="none" stroke={CK} strokeWidth={0.7} strokeDasharray="1.4 1.2">
      {ring(8).map((a) => (
        <ellipse key={a} cx="50" cy="33" rx="3.6" ry="8" transform={`rotate(${a} 50 50)`} />
      ))}
    </g>
    <circle cx="50" cy="50" r="7" fill="#ffffff" stroke={CK} strokeWidth={0.7} />
    <g fill={CK}>
      {ring(6).map((a) => (
        <circle key={a} cx={px(3.6, a)} cy={py(3.6, a)} r={1} />
      ))}
    </g>
  </Roundel>
);
