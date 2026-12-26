"use client";

import { useEffect, useMemo, useState } from "react";
import { geoMercator, geoPath, type GeoProjection } from "d3-geo";
import { feature, merge } from "topojson-client";
import type { FeatureCollection, Geometry, MultiPolygon } from "geojson";
import type {
  GeometryCollection,
  MultiPolygon as TopoMultiPolygon,
  Polygon as TopoPolygon,
  Topology,
} from "topojson-specification";
import { peekFeed } from "@/lib/core/feeds";
import { stateKey } from "@/lib/meetups/meetups";
import { H, ISLANDS, PAD, W } from "@/components/meetups/india-map/constants";
import type { MapGeometry, StateShape } from "@/components/meetups/india-map/types";
import { isIsland, loadTopo } from "@/components/meetups/india-map/utils";

const STATES = "/geo/india-states.json";

/** India drawn from the boundary file. Kept for the visit, so coming back to the page finds the map ready. */
let india: { from: Topology; geo: MapGeometry } | null = null;
function projectIndia(statesTopo: Topology): MapGeometry {
  if (india?.from === statesTopo) return india.geo;
  const obj = statesTopo.objects.states as GeometryCollection<{ name: string }>;
  const fc = feature(statesTopo, obj) as FeatureCollection<Geometry, { name: string }>;
  const projection: GeoProjection = geoMercator().fitExtent(
    [
      [PAD, PAD],
      [W - PAD, H - PAD],
    ],
    fc,
  );
  const path = geoPath(projection);
  const states: StateShape[] = fc.features.map((f) => ({
    key: stateKey(f.properties.name),
    name: f.properties.name,
    d: path(f) ?? "",
    bounds: path.bounds(f),
  }));
  // Every state is a polygon or multipolygon; the file has nothing else.
  const polys = obj.geometries.filter(
    (g): g is TopoPolygon<{ name: string }> | TopoMultiPolygon<{ name: string }> =>
      g.type === "Polygon" || g.type === "MultiPolygon",
  );
  // Mainland and islands are drawn as separate slabs (see ISLANDS).
  const mainland = polys.filter((g) => !isIsland(g.properties?.name ?? ""));
  const islandPolys = polys.filter((g) => isIsland(g.properties?.name ?? ""));
  const outline = path(merge(statesTopo, mainland) as MultiPolygon) ?? "";
  const islandOutline = islandPolys.length ? path(merge(statesTopo, islandPolys) as MultiPolygon) ?? "" : "";
  const islands = states
    .filter((s) => s.key in ISLANDS)
    .map((s) => ({ key: s.key, label: ISLANDS[s.key], bounds: s.bounds }));
  const geo = { projection, path, states, outline, islandOutline, islands };
  india = { from: statesTopo, geo };
  return geo;
}

/** India's states, fetched and projected once. Districts: useDistricts. */
export function useMapGeometry() {
  const [statesTopo, setStatesTopo] = useState<Topology | null>(() => peekFeed<Topology>(STATES) ?? null);
  const [failed, setFailed] = useState(false);

  // ─── Data ──────────────────────────────────────────────────────────

  useEffect(() => {
    let alive = true;
    loadTopo(STATES)
      .then((t) => alive && setStatesTopo(t))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  // ─── Geometry, projected once ──────────────────────────────────────

  const geo = useMemo(() => (statesTopo ? projectIndia(statesTopo) : null), [statesTopo]);

  return { geo, failed };
}
