import type { ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import { toneColor, type Tone } from './palette';
import { GamosaBorder, MekhelaBand, TruckArtBorder } from './Bands';
import { JaaliLattice, PaisleyTile, LotusTile, BlockPrintTile, KolamTile } from './Tiles';
import { RangoliMedallion } from './FloorArt';
import { TruckArtPanel, type TruckArtTone } from './TruckArt';
import { SpotMotif, type SpotMotifName } from './SpotMotifs';

/* ─── Divider centre pieces (24×24, currentColor) ─── */

function CentreLotus() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinejoin="round">
      <path d="M12 4C14.5 8 14.5 12 12 16C9.5 12 9.5 8 12 4Z" />
      <path d="M12 16C8 15 6 12 6.5 8.5C9.5 10 11.5 13 12 16ZM12 16C16 15 18 12 17.5 8.5C14.5 10 12.5 13 12 16Z" />
      <path d="M7 19Q12 21 17 19" />
    </svg>
  );
}
function CentreDiamond() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={22} height={22} fill="currentColor">
      <path d="M10 3h4v2h2v2h2v2h2v2h1v2h-1v2h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-2H3v-2h1V9h2V7h2V5h2Z" />
      <path d="M11 9h2v2h2v2h-2v2h-2v-2H9v-2h2Z" fill="rgb(var(--surface))" />
    </svg>
  );
}
function CentreRangoli() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <ellipse key={a} cx="12" cy="5.2" rx="1.9" ry="3.6" transform={`rotate(${a} 12 12)`} opacity={a % 90 ? 0.55 : 1} />
      ))}
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}
function CentreDots() {
  return (
    <svg aria-hidden="true" viewBox="0 0 30 8" width={30} height={8} fill="currentColor">
      <circle cx="4" cy="4" r="2" />
      <circle cx="15" cy="4" r="3" />
      <circle cx="26" cy="4" r="2" />
    </svg>
  );
}

const CENTRES = { lotus: CentreLotus, diamond: CentreDiamond, rangoli: CentreRangoli, dots: CentreDots };

function Taper({ flip = false }: { flip?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 6" preserveAspectRatio="none" className={cn('h-1.5 min-w-4 flex-1', flip && '-scale-x-100')} fill="currentColor">
      <path d="M0 3L100 1.3V4.7Z" />
    </svg>
  );
}

/**
 * A section separator: two tapering painted lines meeting at a centre motif
 * (or a short Akasha label). Inks itself from --ornament.
 */
export function OrnateDivider({
  motif = 'lotus',
  label,
  tone = 'ornament',
  className,
}: {
  motif?: keyof typeof CENTRES | ReactNode;
  /** Short text in the middle instead of a motif ("Past events"). */
  label?: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const Centre = typeof motif === 'string' && motif in CENTRES ? CENTRES[motif as keyof typeof CENTRES] : null;
  return (
    <div
      role={label ? 'separator' : undefined}
      aria-hidden={label ? undefined : true}
      className={cn('flex w-full items-center gap-2.5', className)}
      style={{ color: toneColor(tone) }}
    >
      <Taper />
      <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-current" />
      {label ? (
        <span className="ed-label shrink-0 px-1 pt-[0.15em] text-ink-muted">{label}</span>
      ) : Centre ? (
        <Centre />
      ) : (
        motif
      )}
      <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-current" />
      <Taper flip />
    </div>
  );
}

const BANDS = {
  gamosa: () => <GamosaBorder size="sm" />,
  mekhela: () => <MekhelaBand size="sm" />,
  truckart: () => <TruckArtBorder size="sm" />,
  none: () => null,
};

const PATTERNS = { jaali: JaaliLattice, paisley: PaisleyTile, lotus: LotusTile, blockprint: BlockPrintTile, kolam: KolamTile };

/**
 * THE page header: the one strong ornament moment on a portal screen.
 * A paper panel with a woven band across the top, a pattern screen on the
 * right melting toward the title, a faint rangoli behind a spot motif, a
 * truck-art eyebrow, the title in Yatra One (printed a hair off-register),
 * a subtitle and an actions slot.
 *
 * Text always sits on the solid side of the panel.
 */
export function OrnateHeader({
  title,
  subtitle,
  eyebrow,
  eyebrowTone = 'night',
  actions,
  motif = 'rhino',
  band = 'mekhela',
  pattern = 'jaali',
  medallion = true,
  size = 'md',
  as: Tag = 'h1',
  className,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  /** A short kicker on a truck-art plate ("Admin · Events"). */
  eyebrow?: ReactNode;
  eyebrowTone?: TruckArtTone;
  /** Buttons/links; one primary at most. */
  actions?: ReactNode;
  /** A spot motif name, your own node, or false for none. */
  motif?: SpotMotifName | ReactNode | false;
  band?: keyof typeof BANDS;
  pattern?: keyof typeof PATTERNS | 'none';
  /** A faint line rangoli behind the motif. */
  medallion?: boolean;
  size?: 'md' | 'lg';
  as?: 'h1' | 'h2';
  className?: string;
  /** Extra content under the header text (tabs, a search box …). */
  children?: ReactNode;
}) {
  const Band = BANDS[band];
  const Pattern = pattern === 'none' ? null : PATTERNS[pattern];
  const motifNode =
    motif === false || motif == null ? null : typeof motif === 'string' ? (
      <SpotMotif name={motif as SpotMotifName} size="100%" />
    ) : (
      motif
    );

  return (
    <header className={cn('relative isolate overflow-hidden rounded-[0.9rem] border border-hairline-strong bg-surface-raised', className)}>
      <Band />
      <div className="relative px-5 py-5 sm:px-7 sm:py-6">
        {Pattern && <Pattern fade="left" className="-z-10" />}
        {medallion && (
          <RangoliMedallion
            size={240}
            className="pointer-events-none absolute -right-14 -top-16 -z-10 opacity-[0.16] sm:-right-10 sm:-top-14"
          />
        )}
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1 space-y-2.5">
            {eyebrow && (
              <TruckArtPanel size="sm" tone={eyebrowTone}>
                {eyebrow}
              </TruckArtPanel>
            )}
            <Tag className={cn('ed-offset text-ink', size === 'lg' ? 'text-display-lg' : 'text-display-sm')}>{title}</Tag>
            {subtitle && <p className="max-w-prose text-body text-ink-muted">{subtitle}</p>}
          </div>
          {motifNode && <div className="relative grid h-16 w-16 shrink-0 place-items-center sm:h-24 sm:w-24">{motifNode}</div>}
        </div>
        {actions && <div className="mt-4 flex flex-wrap items-center gap-2">{actions}</div>}
        {children && <div className="mt-4">{children}</div>}
      </div>
    </header>
  );
}
