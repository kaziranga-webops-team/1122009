import { NextResponse } from "next/server";
import { getCourseChannels } from "@/lib/content/server";
import { cachedPreviewFor, type ChannelPreview } from "@/lib/media/youtubePreview";

/**
 * GET /api/channel-previews: every course channel's YouTube preview (name,
 * picture, latest videos), keyed by the link in the course channels list.
 * Built on the server and cached for six hours, so visitors never wait on
 * YouTube and YouTube is asked at most a few times a day.
 */
export const revalidate = 21600;

export async function GET() {
  const out: Record<string, ChannelPreview> = {};
  try {
    const channels = await getCourseChannels();
    const urls = Array.from(new Set(channels.map((c) => c.url).filter(Boolean)));
    // A few at a time: polite to YouTube, and quick enough.
    for (let i = 0; i < urls.length; i += 6) {
      const batch = urls.slice(i, i + 6);
      const results = await Promise.all(batch.map((u) => cachedPreviewFor(u)));
      batch.forEach((u, k) => {
        const p = results[k];
        if (p) out[u] = p;
      });
    }
  } catch (e) {
    console.error("[channel-previews]", e);
  }
  return NextResponse.json(out);
}
