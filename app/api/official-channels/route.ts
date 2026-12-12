import { NextResponse } from "next/server";
import { OFFICIAL_CHANNELS } from "@/lib/study/officialChannels";
import { cachedPreviewFor, type ChannelPreview } from "@/lib/media/youtubePreview";

/**
 * GET /api/official-channels: IIT Madras's programme channels, in order, each
 * with its YouTube preview (name, picture, latest videos) when YouTube
 * answered. Cached on the server for six hours.
 */
export const revalidate = 21600;

export async function GET() {
  const previews = await Promise.all(OFFICIAL_CHANNELS.map((c) => cachedPreviewFor(c.url).catch(() => null)));
  return NextResponse.json(OFFICIAL_CHANNELS.map((c, i) => ({ ...c, preview: previews[i] as ChannelPreview | null })));
}
