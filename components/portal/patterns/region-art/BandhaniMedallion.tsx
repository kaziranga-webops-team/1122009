import type { FC } from 'react';
import { WHITE } from './constants';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';
import { px, py, ring } from './utils';

/* ─── Bandhani / Mandana · Rajasthan (Other) ─── */
function Cluster({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="1.4" fill="#f6c445" />
      <g fill="#fffaf0">
        <circle cy="-3" r="1.1" />
        <circle cx="3" r="1.1" />
        <circle cy="3" r="1.1" />
        <circle cx="-3" r="1.1" />
      </g>
    </g>
  );
}
export const BandhaniMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill="#b8102a" />
    {ring(14).map((a) => (
      <Cluster key={a} x={px(43, a)} y={py(43, a)} />
    ))}
    <circle cx="50" cy="50" r="36" fill="#a4442a" />
    {/* mandana: white chalk geometry on geru earth */}
    <g fill="none" stroke={WHITE} strokeWidth={1.5} strokeLinejoin="round">
      <rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" />
      <rect x="32" y="32" width="36" height="36" />
      <circle cx="50" cy="50" r="11" />
      {ring(4).map((a) => (
        <path key={a} transform={`rotate(${a} 50 50)`} d="M46 21Q50 16 54 21Q50 26 46 21Z" />
      ))}
    </g>
    <g fill={WHITE}>
      {ring(8, 22.5).map((a) => (
        <circle key={a} cx={px(26, a)} cy={py(26, a)} r={1.3} />
      ))}
    </g>
    <Cluster x={50} y={50} s={1.6} />
  </Roundel>
);
