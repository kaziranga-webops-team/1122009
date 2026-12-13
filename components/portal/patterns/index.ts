// The portal's Indian & Assamese pattern library. See README.md.
export { KZ, INK, toneColor, type Tone } from './palette';
export { GamosaBorder, MekhelaBand, TruckArtBorder, WavesBorder } from './Bands';
export { JaaliLattice, PaisleyTile, ButaTile, LotusTile, BlockPrintTile, KolamTile, PatternPanel } from './Tiles';
export { AlpanaCorner, KolamCorner, CornerOrnaments, RangoliMedallion } from './FloorArt';
export { JharokhaFrame } from './Architecture';
export { TruckArtPanel, TruckFlower, type TruckArtTone } from './TruckArt';
export {
  Japi,
  Xorai,
  Rhino,
  TeaLeaf,
  Dhol,
  Hornbill,
  BrahmaputraWaves,
  Diya,
  AhomRoof,
  SpotMotif,
  SPOT_MOTIFS,
  type SpotMotifName,
  type MotifProps,
} from './SpotMotifs';
export { OrnateDivider, OrnateHeader } from './Ornate';

// The public site's own motifs, re-exported so the portal uses one set.
export { Gamosa, Burst, Postmark, Stamp, ChapterTitle } from '@/components/kz/Motifs';
export { TicketCard, DateStamp, TICKET_STOCK, type TicketStock } from '@/components/kz/TicketCard';
export { getRegionArt, getFolkArt, REGION_FOLK, FOLK_KEYS } from './region-art/regionArt';
export type { RegionArt, FolkKey, MedallionProps, BandPatternProps } from './region-art/types';
