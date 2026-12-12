"use client";

import { useMemo } from "react";
import { geoContains } from "d3-geo";
import { newestFirst, placeKey, stateKey, type MeetupPin } from "@/lib/meetups/meetups";
import { CLUSTER_PX, HOME, W } from "@/components/meetups/india-map/constants";
import type { City, DistrictShape, MapGeometry, View } from "@/components/meetups/india-map/types";
import { cluster, viewFor } from "@/components/meetups/india-map/utils";

/**
 * What the map draws for the meetups: counts per state, towns, the markers
 * for the camera's destination and the districts of the state in focus.
 */
export function useMapLayers({
  pins,
  focus,
  geo,
  districtsByState,
  stageW,
}: {
  pins: MeetupPin[];
  focus: string | null;
  geo: MapGeometry | null;
  districtsByState: Map<string, DistrictShape[]> | null;
  stageW: number;
}) {
  const countByState = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of pins) m.set(stateKey(p.state), (m.get(stateKey(p.state)) ?? 0) + 1);
    return m;
  }, [pins]);

  const cities = useMemo<City[]>(() => {
    if (!geo) return [];
    const groups = new Map<string, MeetupPin[]>();
    for (const p of pins) {
      const id = `${stateKey(p.state)}|${placeKey(p.city || p.district || p.venue)}`;
      const list = groups.get(id) ?? [];
      list.push(p);
      groups.set(id, list);
    }
    return [...groups.entries()].flatMap(([id, list]) => {
      const lon = list.reduce((s, p) => s + p.lon, 0) / list.length;
      const lat = list.reduce((s, p) => s + p.lat, 0) / list.length;
      const xy = geo.projection([lon, lat]);
      if (!xy) return [];
      const first = list[0];
      return [
        {
          id,
          name: first.city || first.district || first.venue,
          stateKey: stateKey(first.state),
          stateName: first.state,
          x: xy[0],
          y: xy[1],
          pins: list,
        },
      ];
    });
  }, [pins, geo]);

  const focusShape = useMemo(() => geo?.states.find((s) => s.key === focus) ?? null, [geo, focus]);
  const target = useMemo<View>(() => (focusShape ? viewFor(focusShape.bounds) : HOME), [focusShape]);

  /** Markers for where the camera is going, not where it is mid-flight —
   *  otherwise they would merge and split a dozen times per zoom. */
  const clusters = useMemo(() => {
    if (!stageW) return [];
    const unitsPerPx = W / stageW;
    const visible = focus ? cities.filter((c) => c.stateKey === focus) : cities;
    return cluster(visible, (CLUSTER_PX * unitsPerPx) / target.k);
  }, [cities, focus, stageW, target.k]);

  const newestKey = useMemo(() => [...pins].sort(newestFirst)[0]?.key, [pins]);

  const focusDistricts = useMemo(() => {
    if (!focus || !districtsByState) return [];
    const inState = pins.filter((p) => stateKey(p.state) === focus);
    return (districtsByState.get(focus) ?? []).map((d) => ({
      ...d,
      meetups: inState.filter((p) => geoContains(d.feature, [p.lon, p.lat])).length,
    }));
  }, [focus, districtsByState, pins]);

  return { countByState, focusShape, target, clusters, newestKey, focusDistricts };
}
