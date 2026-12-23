import type { Community } from "@/lib/communities/communities";
import type { Tier } from "@/lib/council/council";
import type { Region } from "@/lib/portal/regions";

export interface Person {
  id: string;
  name: string;
  role: string;
  tagline: string;
  phone: string;
  email: string;
  image: string;
  tier: Tier;
  team: string;
  tenure: string;
  region: Region | null;
  community: Community | null;
  before: { role: string; tenure: string } | null;
}

export interface Team {
  name: string;
  people: Person[];
}
