"use client";

import { memo } from "react";
import {
  CAVITY,
  FEATHER,
  FOCUS_LAND,
  H,
  HOT,
  INK,
  ISLAND_WALL,
  ISLANDS,
  LIFT,
  LIFT_WALL,
  PALE,
  SEA_SHADOW,
  W,
  WALL_STEPS,
} from "@/components/meetups/india-map/constants";
import type { FocusDistrict, MapGeometry, StateShape, View } from "@/components/meetups/india-map/types";
import { landFill, wallShade } from "@/components/meetups/india-map/utils";

const cameraFor = (view: View) => `translate(${W / 2 - view.k * view.cx} ${H / 2 - view.k * view.cy}) scale(${view.k})`;
/** Screen pixels as map units at a view's zoom. */
const pxAt = (view: View, stageW: number) => (n: number) => (n * (stageW ? W / stageW : 1)) / view.k;

/**
 * The geography as one still picture, drawn at one zoom: the slab of India on
 * the sea with its states shaded by meetups, or (with `state`) the same land
 * closed in on that state, the rest gone pale. Drawn once and then only moved
 * (useMapFlight), so it is memoised and must not be handed anything that
 * changes during a zoom.
 */
function MapPicture({
  geo,
  view,
  stageW,
  state,
  hollow = false,
  hot,
  still,
  countByState,
  onHover,
  onPick,
  onSea,
}: {
  geo: MapGeometry;
  view: View;
  stageW: number;
  /** The state this picture is of; null for all of India. */
  state: string | null;
  /** That state has been lifted out, leaving its hole. */
  hollow?: boolean;
  /** The state under the mouse, or the one being flown to. */
  hot: string | null;
  /** In flight: colours change at once, for a fade would redraw the land on every frame. */
  still: boolean;
  countByState: Map<string, number>;
  onHover: (key: string, over: boolean) => void;
  onPick: (key: string) => void;
  onSea: () => void;
}) {
  const px = pxAt(view, stageW);
  // Close in, only the land that can be seen is drawn.
  const [x0, x1] = [view.cx - W / 2 / view.k, view.cx + W / 2 / view.k];
  const [y0, y1] = [view.cy - H / 2 / view.k, view.cy + H / 2 / view.k];
  const states = state ? geo.states.filter(({ bounds: [[a, b], [c, d]] }) => c >= x0 && a <= x1 && d >= y0 && b <= y1) : geo.states;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="absolute inset-0 h-full w-full"
      // Zoomed in, the neighbouring states run off the edge of the map;
      // feathered, they sink into the sea instead of stopping at a hard
      // rectangle. At India scale the country fits, so nothing is masked.
      style={state && view.k > 1.25 ? FEATHER : undefined}
      aria-hidden="true"
      onClick={onSea}
    >
      <g transform={cameraFor(view)}>
        {SEA_SHADOW.map((sh) => (
          <path key={sh.dy} d={geo.outline} fill="#0a1450" opacity={sh.o} transform={`translate(${px(sh.dx)} ${px(sh.dy)})`} />
        ))}
        {WALL_STEPS.map((o, i) => (
          <path key={o} d={geo.outline} fill={wallShade(i, WALL_STEPS.length)} transform={`translate(0 ${px(o)})`} />
        ))}
        {ISLAND_WALL.map((o, i) => (
          <path key={`i${o}`} d={geo.islandOutline} fill={wallShade(i + 2, WALL_STEPS.length)} stroke={wallShade(i + 2, WALL_STEPS.length)} strokeWidth={1.6} vectorEffect="non-scaling-stroke" transform={`translate(0 ${px(o)})`} />
        ))}

        {states.map((s) => {
          const n = countByState.get(s.key) ?? 0;
          const isFocus = s.key === state;
          // Zoomed in, the rest of India goes pale so the state reads;
          // once the state has lifted out, its place in the slab is a hole.
          const fill = isFocus ? (hollow ? CAVITY : FOCUS_LAND) : state ? PALE : hot === s.key ? HOT : landFill(n);
          return (
            <path
              key={s.key}
              d={s.d}
              fill={fill}
              // An island's rim is its own colour, so an atoll a fraction
              // of a pixel across still shows as a dot of land.
              stroke={s.key in ISLANDS ? fill : "#fffaf0"}
              strokeWidth={s.key in ISLANDS ? 2.4 : 0.9}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              className={`cursor-pointer ${still ? "" : "transition-[fill] duration-300 ease-out"}`}
              // Mouse only: a tap is a click, and a "hover" left behind by
              // a finger would pin the chip to whatever was touched last.
              onPointerEnter={(e) => e.pointerType === "mouse" && onHover(s.key, true)}
              onPointerLeave={() => onHover(s.key, false)}
              onClick={(e) => {
                e.stopPropagation();
                if (!isFocus) onPick(s.key);
              }}
            />
          );
        })}

        <path
          d={geo.outline}
          fill="none"
          stroke={INK}
          strokeOpacity={0.55}
          strokeWidth={1.2}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          pointerEvents="none"
        />

        {/* The island groups, named at India scale. The name sits just
            off the islands, in the open sea toward the mainland, with a
            halo of the sea's own blue so the dotted water never runs
            through the letters. */}
        {!state &&
          geo.islands.map((g) => {
            const [[x0, y0], [, y1]] = g.bounds;
            // On a phone there is no room beside Lakshadweep: its name goes under it instead of off the screen.
            const under = x0 - px(10) < px(g.label.length * 7.5);
            return (
              <text
                key={g.key}
                x={under ? px(4) : x0 - px(10)}
                y={under ? y1 + px(14) : (y0 + y1) / 2}
                textAnchor={under ? "start" : "end"}
                dominantBaseline="middle"
                fontSize={px(13)}
                fontWeight={700}
                fill="#f5e9cf"
                stroke="#2343b8"
                strokeWidth={px(4)}
                strokeLinejoin="round"
                paintOrder="stroke"
                pointerEvents="none"
              >
                {g.label}
              </text>
            );
          })}
      </g>
    </svg>
  );
}

export default memo(MapPicture);

/**
 * The chosen state, lifted out of the slab once the camera settles: a soft
 * shadow and its own wall of soil under it, its districts on top, shaded by
 * their own meetups. A picture of its own, so the lift moves it without
 * redrawing it.
 */
export const LiftedState = memo(function LiftedState({
  view,
  stageW,
  shape,
  districts,
  hover,
  onHover,
  onPick,
  onSea,
}: {
  view: View;
  stageW: number;
  shape: StateShape;
  districts: FocusDistrict[];
  /** The district under the mouse. */
  hover: string | null;
  onHover: (name: string, over: boolean) => void;
  onPick: () => void;
  onSea: () => void;
}) {
  const px = pxAt(view, stageW);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="kz-lift pointer-events-none absolute inset-0 h-full w-full"
      style={{ transform: `translateY(${-LIFT}px)`, ...FEATHER }}
      aria-hidden="true"
      onClick={onSea}
    >
      <defs>
        <clipPath id="kz-focus-clip">
          <path d={shape.d} />
        </clipPath>
        <filter id="kz-focus-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feGaussianBlur stdDeviation={px(10)} />
        </filter>
      </defs>
      <g transform={cameraFor(view)}>
        <path d={shape.d} fill="#0a1450" opacity={0.4} filter="url(#kz-focus-shadow)" transform={`translate(${px(6)} ${px(LIFT + 14)})`} />
        {LIFT_WALL.map((o, i) => (
          <path key={o} d={shape.d} fill={wallShade(i, LIFT_WALL.length)} transform={`translate(0 ${px(o)})`} />
        ))}
        <path d={shape.d} fill={FOCUS_LAND} />
        <g clipPath="url(#kz-focus-clip)">
          {districts.map((d) => (
            <path
              key={d.id}
              d={d.d}
              fill={hover === d.name ? HOT : d.meetups ? landFill(d.meetups) : "transparent"}
              stroke={INK}
              strokeOpacity={0.22}
              strokeWidth={0.8}
              vectorEffect="non-scaling-stroke"
              className="pointer-events-auto transition-[fill] duration-200"
              onPointerEnter={(e) => e.pointerType === "mouse" && onHover(d.name, true)}
              onPointerLeave={() => onHover(d.name, false)}
              onClick={(e) => {
                e.stopPropagation();
                onPick();
              }}
            />
          ))}
        </g>
        <path d={shape.d} fill="none" stroke={INK} strokeOpacity={0.8} strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </g>
    </svg>
  );
});
