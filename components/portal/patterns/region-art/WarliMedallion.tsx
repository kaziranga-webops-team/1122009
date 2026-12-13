import type { FC } from 'react';
import { WHITE } from './constants';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';
import { px, py, ring } from './utils';

/* ─── Warli · Mumbai ─── */
function WarliFigure({ fill = WHITE, transform }: { fill?: string; transform?: string }) {
  return (
    <g transform={transform}>
      <circle cx="50" cy="15" r="2.3" fill={fill} />
      <path d="M46.3 18.3H53.7L50 24.2ZM50 24.2L53.7 30.2H46.3Z" fill={fill} />
      <path d="M47 19.2L42 23.6M53 19.2L58 23.6M47.6 30.2L45.6 36.6M52.4 30.2L54.4 36.6" stroke={fill} strokeWidth={1.3} strokeLinecap="round" fill="none" />
    </g>
  );
}
export const WarliMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill="#8b3a1e" />
    <path
      d={ring(30)
        .map((a) => `M${px(48, a - 6)} ${py(48, a - 6)}L${px(43.5, a)} ${py(43.5, a)}L${px(48, a + 6)} ${py(48, a + 6)}Z`)
        .join('')}
      fill={WHITE}
    />
    {/* the tarpa dance: a ring of dancers, feet to the centre */}
    {ring(9).map((a) => (
      <WarliFigure key={a} transform={`rotate(${a} 50 50)`} />
    ))}
    {/* the tarpa player in the middle */}
    <WarliFigure transform="translate(50 50) scale(0.62) translate(-50 -26)" />
    <path d="M53 37L60 33" stroke={WHITE} strokeWidth={1.4} strokeLinecap="round" />
  </Roundel>
);
