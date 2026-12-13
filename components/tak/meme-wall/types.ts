import type { GalleryRow } from "@/lib/content/api";
import type { WallKind } from "@/components/tak/memes";

export type Filter = "all" | WallKind;
export type Sort = "hot" | "new";

export interface Meme {
  row: GalleryRow;
  id: string;
  likes: number;
  time: number;
  kind: WallKind;
}
