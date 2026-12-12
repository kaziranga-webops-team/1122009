"use client";

import type { Dispatch, SetStateAction } from "react";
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
import type { FocusDistrict, MapGeometry, MapSelection, StateShape, View } from "@/components/meetups/india-map/types";
import { landFill, wallShade } from "@/components/meetups/india-map/utils";

/**
 * The geography: the slab of India on the sea, its states shaded by meetups,
 * and the chosen state lifted out with its districts. SVG in the fixed
 * 1000-wide space, moved by the camera's transform.
 */
export default function MapLand({
  geo,
  view,
  stageW,
  moving,
  focus,
  focusShape,
  focusDistricts,
  countByState,
  hoverState,
  setHoverState,
  hoverDistrict,
  setHoverDistrict,
  activeKey,
  onFocus,
  onOpen,
}: {
  geo: MapGeometry;
  view: View;
  stageW: number;
  moving: boolean;
  focus: string | null;
  focusShape: StateShape | null;
  focusDistricts: FocusDistrict[];
  countByState: Map<string, number>;
  hoverState: string | null;
  setHoverState: Dispatch<SetStateAction<string | null>>;
  hoverDistrict: string | null;
  setHoverDistrict: Dispatch<SetStateAction<string | null>>;
  activeKey: string | null;
  onFocus: (key: string | null) => void;
  onOpen: (selection: MapSelection | null) => void;
}) {
  const transform = `translate(${W / 2 - view.k * view.cx} ${H / 2 - view.k * view.cy}) scale(${view.k})`;
  /** Screen pixels as map units at the current zoom. */
  const px = (n: number) => (n * (stageW ? W / stageW : 1)) / view.k;
  /** The state is out of the slab: zoomed in and the camera at rest. */
  const raised = !!focus && !!focusShape && !moving;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="absolute inset-0 h-full w-full"
      // Zoomed in, the neighbouring states run off the edge of the map;
      // feathered, they sink into the sea instead of stopping at a hard
      // rectangle. At India scale the country fits, so nothing is masked.
      style={view.k > 1.25 ? FEATHER : undefined}
      aria-hidden="true"
      onClick={() => {
        // Open sea: put the card away, then step back out to India.
        if (activeKey) onOpen(null);
        else if (focus) onFocus(null);
      }}
    >
      <defs>
        {focusShape && (
          <clipPath id="kz-focus-clip">
            <path d={focusShape.d} />
          </clipPath>
        )}
        {/* A soft shadow under the state in focus. It is drawn only once
            the camera has settled, so no frame of a zoom pays for a blur. */}
        <filter id="kz-focus-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feGaussianBlur stdDeviation={px(10)} />
        </filter>
      </defs>

      <g transform={transform}>
        {SEA_SHADOW.map((sh) => (
          <path key={sh.dy} d={geo.outline} fill="#0a1450" opacity={sh.o} transform={`translate(${px(sh.dx)} ${px(sh.dy)})`} />
        ))}
        {WALL_STEPS.map((o, i) => (
          <path key={o} d={geo.outline} fill={wallShade(i, WALL_STEPS.length)} transform={`translate(0 ${px(o)})`} />
        ))}
        {ISLAND_WALL.map((o, i) => (
          <path key={`i${o}`} d={geo.islandOutline} fill={wallShade(i + 2, WALL_STEPS.length)} stroke={wallShade(i + 2, WALL_STEPS.length)} strokeWidth={1.6} vectorEffect="non-scaling-stroke" transform={`translate(0 ${px(o)})`} />
        ))}

        {geo.states.map((s) => {
          const n = countByState.get(s.key) ?? 0;
          const isFocus = s.key === focus;
          const hot = !focus && hoverState === s.key;
          // Zoomed in, the rest of India goes pale so the state reads;
          // once the state has lifted out, its place in the slab is a hole.
          const fill = isFocus ? (raised ? CAVITY : FOCUS_LAND) : focus ? PALE : hot ? HOT : landFill(n);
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
              className="cursor-pointer transition-[fill] duration-300 ease-out"
              // Mouse only: a tap is a click, and a "hover" left behind by
              // a finger would pin the chip to whatever was touched last.
              onPointerEnter={(e) => e.pointerType === "mouse" && setHoverState(s.key)}
              onPointerLeave={() => setHoverState((h) => (h === s.key ? null : h))}
              onClick={(e) => {
                e.stopPropagation();
                if (!isFocus) onFocus(s.key);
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
        {!focus &&
          geo.islands.map((g) => {
            const [[x0, y0], [, y1]] = g.bounds;
            return (
              <text
                key={g.key}
                x={x0 - px(10)}
                y={(y0 + y1) / 2}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={px(13)}
                fontWeight={700}
                fill="#f5e9cf"
                stroke="#2343b8"
                strokeWidth={px(4)}
                strokeLinejoin="round"
                paintOrder="stroke"
                pointerEvents="none"
                className="kz-fade-in"
              >
                {g.label}
              </text>
            );
          })}

        {/* The chosen state, lifted out of the slab once the camera
            settles: a soft shadow and its own wall of soil under it, its
            districts on top, shaded by their own meetups. The lift is a
            CSS animation from 0 to the resting offset. */}
        {raised && focusShape && (
          <g className="kz-lift" style={{ transform: `translateY(${-px(LIFT)}px)` }}>
            <path d={focusShape.d} fill="#0a1450" opacity={0.4} filter="url(#kz-focus-shadow)" transform={`translate(${px(6)} ${px(LIFT + 14)})`} />
            {LIFT_WALL.map((o, i) => (
              <path key={o} d={focusShape.d} fill={wallShade(i, LIFT_WALL.length)} transform={`translate(0 ${px(o)})`} />
            ))}
            <path d={focusShape.d} fill={FOCUS_LAND} />
            <g clipPath="url(#kz-focus-clip)">
            {focusDistricts.map((d) => (
              <path
                key={d.id}
                d={d.d}
                fill={hoverDistrict === d.name ? HOT : d.meetups ? landFill(d.meetups) : "transparent"}
                stroke={INK}
                strokeOpacity={0.22}
                strokeWidth={0.8}
                vectorEffect="non-scaling-stroke"
                className="transition-[fill] duration-200"
                onPointerEnter={(e) => e.pointerType === "mouse" && setHoverDistrict(d.name)}
                onPointerLeave={() => setHoverDistrict((h) => (h === d.name ? null : h))}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen(null);
                }}
              />
            ))}
            </g>
            <path d={focusShape.d} fill="none" stroke={INK} strokeOpacity={0.8} strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </g>
        )}
      </g>
    </svg>
  );
}
