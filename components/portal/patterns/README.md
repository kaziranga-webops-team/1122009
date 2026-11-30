# Portal pattern library

Indian and Assamese ornament for the member portal. Everything is decorative (`aria-hidden`), drawn as inline SVG or CSS data-URI backgrounds (no image files), and uses no hooks, so it works in server and client components.

```ts
import { OrnateHeader, OrnateDivider, getRegionArt, Rhino } from '@/components/portal/patterns';
```

## Restraint rules (read first)

- **One strong pattern moment per screen**: the page header (`OrnateHeader`) or a hero. Everything else gets quiet trims.
- **Cards are flat by default.** `Card ornament` defaults to `'none'`. Use a trim on a few cards, not all of them.
- **The offset-print shadow is a signature.** `Button variant="primary"` has it. Beyond that, use `Card signature` / `.ed-signature` on at most one featured item per screen (the member pass, the next event).
- **Never set body text on a busy tile.** Tiles fade (`fade="left"`) toward the text side, or the text sits on a solid plate (`TruckArtPanel`).
- **At most one infinite animation per screen** (`spin` on a medallion, or `lit` on a Diya). All of them stop under reduced motion.
- **Lists:** bands and tiles are one `<div>` each, so they are fine in lists. Don't repeat medallions or spot motifs on every row of a long list.

## Colour

- `KZ`: fixed paint colours (`red #c8102e`, `marigold`, `rani`, `cobalt`, `forest`, `ink`, `cream`, `muga`, `indigo`, `brass` …), used for cloth and tin that keep their colours at night.
- `INK`: theme-aware CSS colours: `ornament` (gamosa red by day, marigold at night), `ornament2` (brass / rani), `line` (spot-motif outline: ink by day, chalk at night).
- `toneColor(tone)`: maps a `Tone` (`'ornament' | 'gamosa' | 'forest' | 'brass' | 'marigold' | 'rani' | 'cobalt' | 'ink'`) to a CSS colour. `forest` follows `--brand`, so it turns marigold at night.
- Tailwind colours added: `text-ornament`, `border-ornament/40`, `text-ornament-2`, `text-motif-line` (all take `/opacity`).

## Page structure

| Export | Props | Where to use it |
|---|---|---|
| `OrnateHeader` | `title`, `subtitle?`, `eyebrow?` (truck-art plate), `eyebrowTone?`, `actions?`, `motif?: SpotMotifName \| ReactNode \| false` (default `'rhino'`), `band?: 'mekhela' \| 'gamosa' \| 'truckart' \| 'none'`, `pattern?: 'jaali' \| 'paisley' \| 'lotus' \| 'blockprint' \| 'kolam' \| 'none'`, `medallion?`, `size?: 'md' \| 'lg'`, `as?: 'h1' \| 'h2'`, `children?` | The top of every portal page. It is the screen's one strong pattern moment. Pick a motif per page. |
| `OrnateDivider` | `motif?: 'lotus' \| 'diamond' \| 'rangoli' \| 'dots' \| ReactNode`, `label?`, `tone?` | Between page sections. With `label` it becomes a `role="separator"` with text ("Past events"). |

## Woven and painted bands (one div each; same colours in both themes)

| Export | Props | CSS class | Where to use it |
|---|---|---|---|
| `GamosaBorder` | `orientation?: 'horizontal' \| 'vertical'`, `size?: 'sm' \| 'lg'` | `.ed-gamosa` (17px), `+ .ed-gamosa-lg` (34px), `.ed-gamosa-v` | The house frame: sidebar edge, modal top edge, login card. Horizontal reuses kz `Gamosa`. |
| `MekhelaBand` | same | `.ed-mekhela` (18px), `.ed-mekhela-lg` (24px), `.ed-mekhela-v` | Page header band, sheet tops, the member pass. |
| `TruckArtBorder` | same | `.ed-truckart` (18px), `.ed-truckart-lg`, `.ed-truckart-v` | Playful places: leaderboard, results, Tak, notifications. |
| `WavesBorder` | — | `.ed-waves` | The foot of a panel, or a water edge under a hero. |
| — | — | `.ed-gamosa-stripe`, `.ed-gamosa-top` | A plain 7px red stripe, or that stripe along the top of any box (`::before`). |

## Textures (mono, re-inked at night, very faint)

Components render an absolute `inset-0` layer, so give the parent `relative` (plus `overflow-hidden` if it is rounded). Props: `fade?: 'none' | 'left' | 'right' | 'down' | 'up' | 'radial'`, `opacity?`, `className`.

| Export | CSS class | Where to use it |
|---|---|---|
| `JaaliLattice` | `.ed-jaali` (`.ed-jaali-faint` is used on `.ed-app`) | Sidebar, header panels, hero banners. |
| `PaisleyTile` / `ButaTile` | `.ed-paisley` | Profile and welcome areas, the empty side of a split panel. |
| `LotusTile` | `.ed-lotus` | Calm grounds: settings and the member pass back. |
| `BlockPrintTile` | `.ed-blockprint` | Gallery and event detail grounds. |
| `KolamTile` | `.ed-kolam` | Empty wells and empty states (used by `EmptyState`). |
| `PatternPanel` | — | `pattern`, `fade`, `opacity`, `children`: a panel whose content sits above a texture. |

Helpers: `.ed-fade-mask` (uses `--fade-to`, default `to left`) and `.ed-fade-radial`.

## Floor art (line ornament in `--ornament`)

| Export | Props | Where to use it |
|---|---|---|
| `AlpanaCorner` | `corner?: 'tl' \| 'tr' \| 'bl' \| 'br'`, `size?`, `tone?` | One corner of a card, sheet or photo. |
| `KolamCorner` | same | The Chennai variant: a dot grid with threaded loops. |
| `CornerOrnaments` | `kind?: 'alpana' \| 'kolam'`, `corners?: 2 \| 4`, `size?`, `inset?`, `tone?`, `opacity?` | Place it first in an `isolate relative` box and it sits behind the content (used by `Card ornament="corners"`). |
| `.ed-corners` / `.ed-corners-2` | CSS vars `--corner`, `--corner-inset`, `--corner-opacity` | The same with no component. Uses `::after`. |
| `RangoliMedallion` | `size?`, `variant?: 'line' \| 'festive'`, `tone?`, `petals?: 8 \| 12 \| 16`, `spin?` | `line` at about 15% opacity behind headings, stats and avatars. `festive` for celebrations and podiums. |

## Architecture and folk poster

| Export | Props | Where to use it |
|---|---|---|
| `JharokhaFrame` | `children`, `width?`, `ratio?` (4/5), `tone?`, `finial?`, `ledge?`, `innerClassName?` | An arched window for avatars, a featured picture or the pass photo. The shape is the `.ed-arch` CSS mask. |
| `TruckArtPanel` | `children`, `tone?: 'night' \| 'marigold' \| 'forest' \| 'rani' \| 'cream'`, `size?: 'sm' \| 'md' \| 'lg'`, `flourish?`, `as?`, `tilt?` | "Horn OK Please" lettering plates: eyebrows, section kickers, status signs. Solid backing, AA text. |
| `TruckFlower` | `size?`, `petal?`, `heart?` | The painter's six-petal full stop. |

## Spot motifs (`MotifProps`: `size?`, `className?`, `style?`, `title?` (sets role img))

`Japi`, `Xorai`, `Rhino` (wears a gamosa), `TeaLeaf` (two leaves and a bud), `Dhol`, `Hornbill`, `BrahmaputraWaves` (`boat?`), `Diya` (`lit?` flickers), `AhomRoof` (Rang Ghar). `SpotMotif name="rhino"` picks one by name. `SPOT_MOTIFS` and the `SpotMotifName` type are exported too. Flat paint with a `--motif-line` outline, so each reads on both themes. Use one per page header or empty state.

## Every region, painted (`regionArt.tsx`)

```tsx
const art = getRegionArt(profile.region); // 'mumbai ', 'Mumbai', '' and null all work
<art.BandPattern size="md" />             // painted band: sm 20 · md 32 · lg 44 · or px
<div className={cn('relative', art.Tile)} /> // faint mono repeat (class)
<art.TileLayer opacity={0.8} />           // the same as an inset-0 overlay
<art.Medallion size={88} />               // a painted roundel for avatar, pass and podium
art.tradition, art.origin, art.blurb, art.palette // { ground, ink, accent, accent2 }
```

| Region | Tradition | Band class | Tile class |
|---|---|---|---|
| (none) → House | Gamosa and japi (Assam) | `.ed-gamosa` | `.ed-jaali` |
| Mumbai | Warli: white circle-and-triangle figures in a tarpa ring, on red ochre `#8b3a1e` | `.ed-folk-warli` | `.ed-folk-tile-warli` |
| Patna | Madhubani: double outlines, cross-hatched borders, the fish pair, lotus | `.ed-folk-madhubani` | `.ed-folk-tile-madhubani` |
| Chennai | Kolam: rice-flour loops round a pulli dot grid, kaavi stripes | `.ed-folk-kolam` | `.ed-folk-tile-kolam` |
| Kolkata | Alpana and kantha: lotus vine on lal-paar red, running stitch | `.ed-folk-alpana` | `.ed-folk-tile-alpana` |
| Lucknow | Chikankari: white-on-white shadow-work flowers on mint muslin | `.ed-folk-chikankari` | `.ed-folk-tile-chikankari` |
| Chandigarh | Phulkari: bagh lozenges in gold and saffron darning floats on maroon | `.ed-folk-phulkari` | `.ed-folk-tile-phulkari` |
| Hyderabad | Kalamkari: pen-drawn vine and tree of life, madder, indigo, mustard | `.ed-folk-kalamkari` | `.ed-folk-tile-kalamkari` |
| Bengaluru | Kasuti: counted-stitch gopuram and crosses on dark Ilkal | `.ed-folk-kasuti` | `.ed-folk-tile-kasuti` |
| Delhi | Mughal jaali: 8-point star screen in sandstone, parchin kari flower | `.ed-folk-jaali` | `.ed-folk-tile-jaali` |
| Other | Bandhani and mandana: tie-dye dot clusters, chalk on geru | `.ed-folk-bandhani` | `.ed-folk-tile-bandhani` |

Also exported: `getFolkArt(key)`, `FOLK_KEYS`, `REGION_FOLK`, and the types `RegionArt`, `FolkKey`, `MedallionProps`, `BandPatternProps`. Bands and medallions keep their own painted ground in both themes. Tiles re-ink at night (cream at about 7%).

The drawings follow each tradition's visual grammar. The research sketches in the session scratchpad arrived after the drawings were made: they were cross-checked, and the phulkari was changed to horizontal darning floats to match them.

## Re-exported from the public site

`Gamosa`, `Burst` (film-hoarding sunburst), `Postmark`, `Stamp`, `ChapterTitle` (components/kz/Motifs) and `TicketCard`, `DateStamp`, `TICKET_STOCK` (components/kz/TicketCard).

## Other CSS in app/portal.css

- `.ed-signature` / `.ed-signature-lg`, `shadow-signature`: the offset-print signature (1–2 per screen).
- `.ed-paper-card`: a flat paper card.
- `.ed-btn` (`--btn-face`, `--btn-edge`, `--cut`, `.ed-btn--signature`): the signboard button plate used by `Button`.
- `.ed-ledger`: the bahi-khata table (red margin rule, ruled rows, Akasha head), used by `DataTable`.
- `.ed-skeleton`: a warm paper shimmer.
- `.ed-stamp`, `.ed-ticket` (+ `.ed-ticket-shadow`, `.ed-tearline`), `.ed-perforated`, `.ed-signboard`, `.ed-ruled`, `.ed-offset`, `.ed-hatch`, `.ed-halftone`: retro print pieces.
- Motion: `.ed-spin-slow` (90s), `.ed-flicker`, `.ed-settle`, `.ed-pop-in`, `.ed-wobble`, `.ed-press`. All are transform or opacity only and are disabled under reduced motion.
