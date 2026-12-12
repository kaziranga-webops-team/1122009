import type { CSSProperties, FC, ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import { toRegion, type Region } from '@/lib/portal/regions';
import { KZ } from './palette';

/*
 * EVERY REGION, PAINTED.
 *
 * Each region of the house gets its own folk-art tradition. The house frame
 * stays Assamese (gamosa, mekhela, xorai, japi, rhino); a member's region is
 * the personal layer on their greeting band, pass, avatar ring, podium.
 *
 *   const art = getRegionArt(profile.region);
 *   <art.BandPattern size="md" />           painted header band (CSS, one div)
 *   <div className={art.Tile} />           faint mono repeat (theme-aware)
 *   <art.Medallion size={88} />            a painted roundel (inline SVG)
 *
 * Drawn from each tradition's visual grammar (the research sketches were
 * not ready, see README). All decorative: aria-hidden.
 */

export type FolkKey =
  | 'house'
  | 'warli'
  | 'madhubani'
  | 'kolam'
  | 'alpana'
  | 'chikankari'
  | 'phulkari'
  | 'kalamkari'
  | 'kasuti'
  | 'jaali'
  | 'bandhani';

export interface MedallionProps {
  size?: number | string;
  className?: string;
  style?: CSSProperties;
  /** Slow 90s turn. One ambient element per screen at most. */
  spin?: boolean;
}

export interface BandPatternProps {
  /** sm 20px · md 32px · lg 44px, or a number of px. */
  size?: 'sm' | 'md' | 'lg' | number;
  className?: string;
  style?: CSSProperties;
}

export interface RegionArt {
  key: FolkKey;
  region: Region | 'House';
  tradition: string;
  origin: string;
  /** One line on the tradition, for a tooltip or the pass's back. */
  blurb: string;
  /** Hex colours of the tradition: its ground, its line, two accents. */
  palette: { ground: string; ink: string; accent: string; accent2: string };
  /** CSS class of the painted band (needs a height). */
  bandClass: string;
  /** CSS class of the faint background repeat. */
  Tile: string;
  BandPattern: FC<BandPatternProps>;
  /** The Tile as an absolutely positioned overlay layer. */
  TileLayer: FC<{ className?: string; opacity?: number }>;
  Medallion: FC<MedallionProps>;
}

/* ─── helpers ─── */

const C = 50;
const ring = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => (i * 360) / n + offset);
const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
const px = (r: number, deg: number) => +(C + Math.cos(rad(deg)) * r).toFixed(2);
const py = (r: number, deg: number) => +(C + Math.sin(rad(deg)) * r).toFixed(2);
/** A petal pointing up from radius r1 to r2, half-width w (100 viewBox). */
const petal = (r1: number, r2: number, w: number) => {
  const y1 = C - r1;
  const y2 = C - r2;
  const h = r2 - r1;
  return `M${C} ${y1}C${C + w} ${y1 - h * 0.3} ${C + w * 0.8} ${y2 + h * 0.25} ${C} ${y2}C${C - w * 0.8} ${y2 + h * 0.25} ${C - w} ${y1 - h * 0.3} ${C} ${y1}Z`;
};
const star8 = (R: number) => {
  const r = (R * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8);
  return (
    'M' +
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * Math.PI) / 8 - Math.PI / 2;
      const d = i % 2 ? r : R;
      return `${(C + Math.cos(a) * d).toFixed(2)} ${(C + Math.sin(a) * d).toFixed(2)}`;
    }).join('L') +
    'Z'
  );
};

function Roundel({ size = 96, className, style, spin, children }: MedallionProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={cn('shrink-0', spin && 'ed-spin-slow', className)}
      style={style}
    >
      {children}
    </svg>
  );
}

const WHITE = '#f6efe2';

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
const WarliMedallion: FC<MedallionProps> = (p) => (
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

/* ─── Madhubani · Patna ─── */
const ML = '#1c130c';
function MadhuFish({ transform }: { transform?: string }) {
  return (
    <g transform={transform} strokeLinejoin="round">
      <path d="M8 20L2 13V27Z" fill="#c8102e" stroke={ML} strokeWidth={0.9} />
      <path d="M8 20Q22 9 38 20Q22 31 8 20Z" fill="#f6b51e" stroke={ML} strokeWidth={1} />
      <path d="M11.5 20Q22 12.4 34.5 20Q22 27.6 11.5 20Z" fill="none" stroke={ML} strokeWidth={0.7} />
      <path d="M17 16.4L25 23.6M21 15.2L28 21.6M17 23.6L25 16.4M21 24.8L28 18.4" stroke={ML} strokeWidth={0.55} />
      <circle cx="31.5" cy="19" r="1.7" fill="#fffaf0" stroke={ML} strokeWidth={0.7} />
      <circle cx="31.8" cy="19" r="0.7" fill={ML} />
    </g>
  );
}
const MadhubaniMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="48.5" fill="#c8102e" stroke={ML} strokeWidth={1} />
    <path d={ring(56).map((a) => `M${px(42, a)} ${py(42, a)}L${px(48, a + 4)} ${py(48, a + 4)}`).join('')} stroke={ML} strokeWidth={0.6} />
    <circle cx="50" cy="50" r="42" fill="#f7ecd2" stroke={ML} strokeWidth={1} />
    <circle cx="50" cy="50" r="39.5" fill="none" stroke={ML} strokeWidth={0.6} />
    {/* the pair of fish: plenty, and a good marriage */}
    <MadhuFish transform="translate(29 13) scale(1.08)" />
    <MadhuFish transform="rotate(180 50 50) translate(29 13) scale(1.08)" />
    {ring(6).map((a) => (
      <ellipse key={a} cx="50" cy="45.4" rx="2" ry="3.4" transform={`rotate(${a} 50 50)`} fill="#2f7d55" stroke={ML} strokeWidth={0.6} />
    ))}
    <circle cx="50" cy="50" r="2.4" fill="#f6b51e" stroke={ML} strokeWidth={0.6} />
  </Roundel>
);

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
const KolamMedallion: FC<MedallionProps> = (p) => (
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

/* ─── Alpana / Kantha · Kolkata ─── */
const AlpanaMedallion: FC<MedallionProps> = (p) => (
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

/* ─── Chikankari · Lucknow ─── */
const CK = '#a9bfb3';
const ChikankariMedallion: FC<MedallionProps> = (p) => (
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

/* ─── Phulkari · Chandigarh ─── */
const PHUL_FLOSS = Array.from({ length: 22 }, (_, i) => {
  const y = 8.5 + i * 3.8;
  const half = Math.sqrt(Math.max(0, 42 * 42 - (y - 50) ** 2));
  return `M${(50 - half).toFixed(1)} ${y.toFixed(1)}H${(50 + half).toFixed(1)}`;
}).join('');
const PhulkariMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill="#7a1325" />
    <path
      d={ring(32)
        .map((a) => `M${px(48.5, a - 5.6)} ${py(48.5, a - 5.6)}L${px(44.5, a)} ${py(44.5, a)}L${px(48.5, a + 5.6)} ${py(48.5, a + 5.6)}Z`)
        .join('')}
      fill="#f6b51e"
    />
    {ring(8).map((a, i) => (
      <g key={a} transform={`rotate(${a} 50 50)`}>
        <path d="M50 44L41 27L50 9Z" fill={i % 2 ? '#f08a24' : '#f6b51e'} />
        <path d="M50 44L59 27L50 9Z" fill={i % 2 ? '#f6b51e' : '#f08a24'} />
      </g>
    ))}
    <path d="M50 40L60 50L50 60L40 50Z" fill="#e2387a" />
    <path d="M50 45L55 50L50 55L45 50Z" fill="#fffaf0" />
    {/* darning floats: phulkari is worked in long horizontal silk stitches */}
    <path d={PHUL_FLOSS} stroke="#5a0f0a" strokeWidth={0.45} opacity={0.45} />
  </Roundel>
);

/* ─── Kalamkari · Hyderabad ─── */
const KL = '#2a1a10';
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
const KalamkariMedallion: FC<MedallionProps> = (p) => (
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

/* ─── Kasuti · Bengaluru ─── */
const KasutiMedallion: FC<MedallionProps> = (p) => {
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

/* ─── Mughal jaali · Delhi ─── */
const JaaliMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill="#9c3d26" />
    <circle cx="50" cy="50" r="45" fill="none" stroke="#f3e7d3" strokeWidth={2.4} />
    <path d={star8(38)} fill="#4a1a10" stroke="#f3e7d3" strokeWidth={2} strokeLinejoin="round" />
    {ring(8).map((a) => (
      <path key={a} d={`M${px(38, a)} ${py(38, a)}L${px(45, a)} ${py(45, a)}`} stroke="#f3e7d3" strokeWidth={2} />
    ))}
    <path d={star8(24)} fill="#f3e7d3" stroke="#d9c7a8" strokeWidth={0.8} strokeLinejoin="round" />
    {/* parchin kari: a flower inlaid in the marble */}
    {ring(4, 45).map((a) => (
      <ellipse key={`l${a}`} cx="50" cy="38.5" rx="2.2" ry="5" transform={`rotate(${a} 50 50)`} fill="#2f7d55" />
    ))}
    {ring(5).map((a) => (
      <ellipse key={a} cx="50" cy="44" rx="3.4" ry="5.6" transform={`rotate(${a} 50 50)`} fill="#c8102e" />
    ))}
    <circle cx="50" cy="50" r="3" fill="#f6b51e" />
  </Roundel>
);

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
const BandhaniMedallion: FC<MedallionProps> = (p) => (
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

/* ─── The house: a japi seen from above ─── */
const HouseMedallion: FC<MedallionProps> = (p) => (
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

/* ─── the catalogue ─── */

type Spec = Omit<RegionArt, 'region' | 'BandPattern' | 'TileLayer' | 'bandClass' | 'Tile'> & { band: string; tile: string };

const SPECS: Record<FolkKey, Spec> = {
  house: {
    key: 'house',
    tradition: 'Gamosa & japi',
    origin: 'Assam',
    blurb: 'The house frame: the red-on-white gamosa weave and the japi, the bamboo hat of Assam.',
    palette: { ground: KZ.cream, ink: KZ.ink, accent: KZ.red, accent2: KZ.forest },
    band: 'ed-gamosa',
    tile: 'ed-jaali',
    Medallion: HouseMedallion,
  },
  warli: {
    key: 'warli',
    tradition: 'Warli',
    origin: 'Maharashtra',
    blurb: 'White rice-paste figures of circle and triangle on red ochre, dancing the tarpa in a ring.',
    palette: { ground: '#8b3a1e', ink: WHITE, accent: '#f6b51e', accent2: '#5e4a35' },
    band: 'ed-folk-warli',
    tile: 'ed-folk-tile-warli',
    Medallion: WarliMedallion,
  },
  madhubani: {
    key: 'madhubani',
    tradition: 'Madhubani',
    origin: 'Bihar (Mithila)',
    blurb: 'Double outlines and cross-hatching, with the fish of plenty and the lotus.',
    palette: { ground: '#f7ecd2', ink: ML, accent: '#c8102e', accent2: '#f6b51e' },
    band: 'ed-folk-madhubani',
    tile: 'ed-folk-tile-madhubani',
    Medallion: MadhubaniMedallion,
  },
  kolam: {
    key: 'kolam',
    tradition: 'Kolam',
    origin: 'Tamil Nadu',
    blurb: 'Rice-flour loops drawn round a grid of pulli dots at the threshold each dawn.',
    palette: { ground: '#33241c', ink: '#fbf6ea', accent: '#b0452c', accent2: '#f6b51e' },
    band: 'ed-folk-kolam',
    tile: 'ed-folk-tile-kolam',
    Medallion: KolamMedallion,
  },
  alpana: {
    key: 'alpana',
    tradition: 'Alpana & kantha',
    origin: 'Bengal',
    blurb: 'Rice-paste lotus vines on the red of a lal-paar sari, edged in kantha running stitch.',
    palette: { ground: '#a3201d', ink: WHITE, accent: '#f6b51e', accent2: '#fffaf0' },
    band: 'ed-folk-alpana',
    tile: 'ed-folk-tile-alpana',
    Medallion: AlpanaMedallion,
  },
  chikankari: {
    key: 'chikankari',
    tradition: 'Chikankari',
    origin: 'Lucknow',
    blurb: 'White-on-white shadow-work flowers stitched into fine muslin.',
    palette: { ground: '#dde8e1', ink: '#ffffff', accent: CK, accent2: '#3f6f5c' },
    band: 'ed-folk-chikankari',
    tile: 'ed-folk-tile-chikankari',
    Medallion: ChikankariMedallion,
  },
  phulkari: {
    key: 'phulkari',
    tradition: 'Phulkari',
    origin: 'Punjab',
    blurb: 'Satin-stitch silk flowers in gold and saffron on maroon khaddar.',
    palette: { ground: '#7a1325', ink: '#f6b51e', accent: '#f08a24', accent2: '#e2387a' },
    band: 'ed-folk-phulkari',
    tile: 'ed-folk-tile-phulkari',
    Medallion: PhulkariMedallion,
  },
  kalamkari: {
    key: 'kalamkari',
    tradition: 'Kalamkari',
    origin: 'Andhra & Telangana',
    blurb: 'Pen-drawn trees of life in madder red, indigo and mustard on unbleached cotton.',
    palette: { ground: '#efe2c4', ink: KL, accent: '#9a2c1e', accent2: '#2b3a67' },
    band: 'ed-folk-kalamkari',
    tile: 'ed-folk-tile-kalamkari',
    Medallion: KalamkariMedallion,
  },
  kasuti: {
    key: 'kasuti',
    tradition: 'Kasuti',
    origin: 'Karnataka',
    blurb: 'Counted-thread temple towers and cross stitches on dark Ilkal cloth.',
    palette: { ground: '#1f1b2e', ink: '#f5e9cf', accent: '#f08a24', accent2: '#5fbf7a' },
    band: 'ed-folk-kasuti',
    tile: 'ed-folk-tile-kasuti',
    Medallion: KasutiMedallion,
  },
  jaali: {
    key: 'jaali',
    tradition: 'Mughal jaali',
    origin: 'Delhi',
    blurb: 'Eight-point star screens cut in red sandstone, with flowers inlaid in marble.',
    palette: { ground: '#9c3d26', ink: '#f3e7d3', accent: '#4a1a10', accent2: '#c8102e' },
    band: 'ed-folk-jaali',
    tile: 'ed-folk-tile-jaali',
    Medallion: JaaliMedallion,
  },
  bandhani: {
    key: 'bandhani',
    tradition: 'Bandhani & mandana',
    origin: 'Rajasthan',
    blurb: 'Tie-dye dot clusters on red, and white chalk mandana on the geru-washed floor.',
    palette: { ground: '#b8102a', ink: '#fffaf0', accent: '#f6c445', accent2: '#a4442a' },
    band: 'ed-folk-bandhani',
    tile: 'ed-folk-tile-bandhani',
    Medallion: BandhaniMedallion,
  },
};

export const REGION_FOLK: Record<Region, FolkKey> = {
  Mumbai: 'warli',
  Patna: 'madhubani',
  Chennai: 'kolam',
  Kolkata: 'alpana',
  Lucknow: 'chikankari',
  Chandigarh: 'phulkari',
  Hyderabad: 'kalamkari',
  Bengaluru: 'kasuti',
  Delhi: 'jaali',
  Other: 'bandhani',
};

const BAND_PX = { sm: 20, md: 32, lg: 44 };

const cache = new Map<FolkKey, Omit<RegionArt, 'region'>>();

function build(key: FolkKey): Omit<RegionArt, 'region'> {
  const hit = cache.get(key);
  if (hit) return hit;
  const { band, tile, ...spec } = SPECS[key];
  const BandPattern: FC<BandPatternProps> = ({ size = 'md', className, style }) => {
    const h = typeof size === 'number' ? size : BAND_PX[size];
    return (
      <div
        aria-hidden="true"
        className={cn(band, 'w-full shrink-0', className)}
        // the gamosa class has a fixed tile size; the folk bands already scale
        style={{ height: h, ...(key === 'house' ? { backgroundSize: 'auto 100%' } : null), ...style }}
      />
    );
  };
  BandPattern.displayName = `${spec.tradition}Band`;
  const TileLayer: FC<{ className?: string; opacity?: number }> = ({ className, opacity = 1 }) => (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0', tile, className)} style={{ opacity }} />
  );
  TileLayer.displayName = `${spec.tradition}Tile`;
  const art = { ...spec, bandClass: band, Tile: tile, BandPattern, TileLayer };
  cache.set(key, art);
  return art;
}

/**
 * The folk-art set for a member's region. Accepts the stored region string
 * in any case ("mumbai ", "MUMBAI"); empty or missing gives the house's own
 * Assamese set; an unknown city gives 'Other' (Rajasthan).
 */
export function getRegionArt(region: Region | string | null | undefined): RegionArt {
  const r = toRegion(region ?? '');
  if (!r) return { ...build('house'), region: 'House' };
  return { ...build(REGION_FOLK[r]), region: r };
}

/** The set for a tradition by name (for galleries and previews). */
export function getFolkArt(key: FolkKey): Omit<RegionArt, 'region'> {
  return build(key);
}

export const FOLK_KEYS = Object.keys(SPECS) as FolkKey[];
