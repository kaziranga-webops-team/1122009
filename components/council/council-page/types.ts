import type { Member } from "@/components/home/council/members";
import type { Community } from "@/lib/communities/communities";
import type { Tier } from "@/lib/council/council";
import type { Region } from "@/lib/portal/regions";

export type Person = Member & { tier: Tier; team: string; tenure: string; region: Region | null; community: Community | null };
