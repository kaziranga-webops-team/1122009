import type { CSSProperties } from 'react';
import { cutCorners } from '../shared';
import { BUTTON_TONE, type FxButtonTone } from '@/components/portal/fx/ornament/constants';

export function boardStyle(tone: FxButtonTone, corner = 9): CSSProperties {
  const t = BUTTON_TONE[tone];
  return { background: t.bg, color: t.fg, clipPath: cutCorners(corner) };
}
