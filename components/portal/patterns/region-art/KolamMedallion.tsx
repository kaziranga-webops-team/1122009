import type { FC } from 'react';
import { WHITE } from './constants';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';
import { petal, px, py, ring } from './utils';

/* ─── Kolam · Chennai ─── */
const kolamLoop = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 160; i++) {
    const t = (i / 160) * 360;
    const r = 37.5 + 6 * Math.cos((8 * t * Math.PI) / 180);
    pts.push(`${px(r, t)} ${py(r, t)}`);
  }
  return 'M' + pts.join('L') + 'Z';
})();
export const KolamMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill="#33241c" />
    <circle cx="50" cy="50" r="46.5" fill="none" stroke="#b0452c" strokeWidth={3} />
    <g fill="none" stroke={WHITE} strokeWidth={1.4} strokeLinejoin="round">
      {ring(8, 22.5).map((a) => (
        <path key={a} transform={`rotate(${a} 50 50)`} d={petal(5, 29, 7)} />
      ))}
      <path d={kolamLoop} />
      <circle cx="50" cy="50" r="5" />
    </g>
    <g fill={WHITE}>
      <circle cx="50" cy="50" r="1.6" />
      {ring(8, 22.5).map((a) => (
        <circle key={`i${a}`} cx={px(18, a)} cy={py(18, a)} r={1.6} />
      ))}
      {ring(8).map((a) => (
        <circle key={`o${a}`} cx={px(37, a)} cy={py(37, a)} r={1.6} />
      ))}
    </g>
  </Roundel>
);
