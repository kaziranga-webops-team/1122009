import type { FC } from 'react';
import { KL } from './constants';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';

/* ─── Kalamkari · Hyderabad ─── */
function KalamFlower({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-6 2Q0 -9 6 2Z" fill="#9a2c1e" stroke={KL} strokeWidth={0.8} />
      <path d="M-3.5 1.5Q0 -5 3.5 1.5Z" fill="#c99a2e" stroke={KL} strokeWidth={0.6} />
      <circle cx="0" cy="2.6" r="1.7" fill="#2b3a67" stroke={KL} strokeWidth={0.6} />
    </g>
  );
}
function KalamLeaf({ x, y, rot }: { x: number; y: number; rot: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M0 -5Q5 0 0 5Q-5 0 0 -5Z" fill="#2b3a67" stroke={KL} strokeWidth={0.7} />
      <path d="M0 -4V4" stroke="#c99a2e" strokeWidth={0.5} />
    </g>
  );
}
export const KalamkariMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill="#efe2c4" />
    <circle cx="50" cy="50" r="46" fill="none" stroke="#9a2c1e" strokeWidth={4} />
    <circle cx="50" cy="50" r="43.2" fill="none" stroke={KL} strokeWidth={0.6} />
    {/* the tree of life on its mound */}
    <path d="M33 82Q50 72 67 82Z" fill="#9a2c1e" stroke={KL} strokeWidth={0.8} />
    <path d="M50 79C48 68 52 60 50 50C49 42 50 34 50 26" fill="none" stroke={KL} strokeWidth={2.2} strokeLinecap="round" />
    <path d="M50 60Q38 56 31 45M50 60Q62 56 69 45M50 45Q41 40 37 30M50 45Q59 40 63 30" fill="none" stroke={KL} strokeWidth={1.3} strokeLinecap="round" />
    <KalamLeaf x={40} y={54} rot={-55} />
    <KalamLeaf x={60} y={54} rot={55} />
    <KalamLeaf x={43} y={38} rot={-50} />
    <KalamLeaf x={57} y={38} rot={50} />
    <KalamLeaf x={47} y={66} rot={-30} />
    <KalamLeaf x={53} y={70} rot={30} />
    <KalamFlower x={31} y={44} />
    <KalamFlower x={69} y={44} />
    <KalamFlower x={37} y={29} s={0.9} />
    <KalamFlower x={63} y={29} s={0.9} />
    <KalamFlower x={50} y={24} s={1.1} />
  </Roundel>
);
