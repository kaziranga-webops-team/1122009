"use client";

import { useEffect, useMemo, useState } from "react";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, Geometry } from "geojson";
import type { GeometryCollection, GeometryObject, Topology } from "topojson-specification";
import { stateKey, type MeetupPin } from "@/lib/meetups/meetups";
import type { FocusDistrict, MapGeometry } from "@/components/meetups/india-map/types";
import { loadTopo } from "@/components/meetups/india-map/utils";

type Place = { name: string; state: string };

const NONE: FocusDistrict[] = [];

/**
 * The districts of one state, with how many meetups fall in each. The file
 * waits for the first zoom, and only that state's districts are worked out,
 * once the camera has landed (`settled`): doing all 700-odd in the middle of
 * the first zoom made it stutter.
 */
export function useDistricts({ focus, settled, geo, pins }: { focus: string | null; settled: boolean; geo: MapGeometry | null; pins: MeetupPin[] }) {
  const [topo, setTopo] = useState<Topology | null>(null);

  useEffect(() => {
    if (!focus || topo) return;
    let alive = true;
    loadTopo("/geo/india-districts.json")
      .then((t) => alive && setTopo(t))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [focus, topo]);

  return useMemo<FocusDistrict[]>(() => {
    if (!topo || !geo || !focus || !settled) return NONE;
    const inState = pins.filter((p) => stateKey(p.state) === focus);
    const all = (topo.objects.districts as GeometryCollection<Place>).geometries as GeometryObject<Place>[];
    return all
      .filter((g) => stateKey((g.properties as Place | undefined)?.state || "") === focus)
      .map((g, i) => {
        const f = feature(topo, g) as Feature<Geometry, Place>;
        return {
          id: `${focus}-${i}`,
          name: f.properties.name,
          d: geo.path(f) ?? "",
          feature: f,
          meetups: inState.filter((p) => geoContains(f, [p.lon, p.lat])).length,
        };
      });
  }, [topo, geo, focus, settled, pins]);
}
