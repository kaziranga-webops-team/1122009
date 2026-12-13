import { KZ } from '@/components/portal/patterns/palette';
import { AlpanaMedallion } from './AlpanaMedallion';
import { BandhaniMedallion } from './BandhaniMedallion';
import { ChikankariMedallion } from './ChikankariMedallion';
import { CK, KL, ML, WHITE } from './constants';
import { HouseMedallion } from './HouseMedallion';
import { JaaliMedallion } from './JaaliMedallion';
import { KalamkariMedallion } from './KalamkariMedallion';
import { KasutiMedallion } from './KasutiMedallion';
import { KolamMedallion } from './KolamMedallion';
import { MadhubaniMedallion } from './MadhubaniMedallion';
import { PhulkariMedallion } from './PhulkariMedallion';
import type { FolkKey, Spec } from './types';
import { WarliMedallion } from './WarliMedallion';

/* ─── the catalogue ─── */

export const SPECS: Record<FolkKey, Spec> = {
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
