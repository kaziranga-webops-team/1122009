import type { GeoPath, GeoProjection } from "d3-geo";
import type { Feature, Geometry } from "geojson";
import type { MeetupPin } from "@/lib/meetups/meetups";

export type StateShape = {
  key: string;
  name: string;
  d: string;
  bounds: [[number, number], [number, number]];
};

export type DistrictShape = {
  id: string;
  name: string;
  d: string;
  feature: Feature<Geometry, { name: string; state: string }>;
};

/** A district of the state in focus, with how many meetups fall inside it. */
export type FocusDistrict = DistrictShape & { meetups: number };

/** India projected once: the states, the slab outlines and the island groups. */
export type MapGeometry = {
  projection: GeoProjection;
  path: GeoPath;
  states: StateShape[];
  outline: string;
  islandOutline: string;
  islands: { key: string; label: string; bounds: [[number, number], [number, number]] }[];
};

export type City = {
  id: string;
  name: string;
  stateKey: string;
  stateName: string;
  x: number;
  y: number;
  pins: MeetupPin[];
};

export type Cluster = {
  id: string;
  x: number;
  y: number;
  cities: City[];
  pins: MeetupPin[];
};

/** Where the camera is: a point in projected space, and how far in. */
export type View = { cx: number; cy: number; k: number };

export type Spotlight = { key: string; nonce: number } | null;

/** A marker the visitor chose: its meetups (newest first), and which one to show. */
export type MapSelection = {
  /** "Agra", "Agra +2", or the state at India scale. */
  title: string;
  /** Every town the marker stands for, when it is more than one. */
  places: string[];
  pins: MeetupPin[];
  index: number;
};
