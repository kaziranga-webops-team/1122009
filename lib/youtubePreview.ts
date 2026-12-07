// ─────────────────────────────────────────────────────────────────────────────
// What a YouTube channel or playlist looks like right now, for the Study
// zone's channel cards and the IITM corner's official channels: its name,
// logo, banner, counts, description and latest videos. Read without an API
// key: a channel's own page (for its id, logo, banner and counts) and the
// public RSS feeds (for videos). A playlist gets the logo of the channel that
// owns it. Server only; each YouTube answer is cached for six hours. Anything
// that fails returns null (or leaves a field empty) and the card falls back to
// what is kept in the database.
// ─────────────────────────────────────────────────────────────────────────────
import { unstable_cache } from "next/cache";

export interface ChannelVideo {
  id: string;
  title: string;
  published: string;
}

export interface ChannelPreview {
  kind: "channel" | "playlist";
  /** The channel's or playlist's own name on YouTube. */
  name: string;
  /** The channel's logo (for a playlist, its owner's). */
  avatar: string | null;
  /** The channel's banner image, when it has one. */
  banner: string | null;
  /** "@handle" of the channel (for a playlist, its owner's), when known. */
  handle: string | null;
  /** As YouTube writes them: "245K", "9.3K". Empty when the channel hides them. */
  subscribers: string;
  videoCount: string;
  /** The channel's own description, shortened. */
  description: string;
  /** Newest first; at most 4. */
  videos: ChannelVideo[];
}

const TIMEOUT_MS = 6000;
const UA = { "User-Agent": "Mozilla/5.0 (compatible; KazirangaHouseSite/1.0)", "Accept-Language": "en" };
const YT_IMAGE = /^https:\/\/yt3\.(googleusercontent|ggpht)\.com\//;

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\\u0026/g, "&");

async function text(url: string): Promise<string | null> {
  try {
    // Not cached here: channel pages are over 2 MB. The small result is
    // cached instead (cachedPreviewFor below).
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    return r.ok ? await r.text() : null;
  } catch {
    return null;
  }
}

/** The feed's title, its channel id and its first few videos. */
function readFeed(xml: string): { name: string; channelId: string | null; videos: ChannelVideo[] } {
  const name = decode((xml.match(/<title>([^<]*)<\/title>/) || [])[1] || "");
  const channelId = (xml.match(/<yt:channelId>(UC[\w-]{22})<\/yt:channelId>/) || [])[1] || null;
  const videos: ChannelVideo[] = [];
  for (const entry of xml.split("<entry>").slice(1, 5)) {
    const id = (entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1];
    if (!id) continue;
    videos.push({
      id,
      title: decode((entry.match(/<title>([^<]*)<\/title>/) || [])[1] || ""),
      published: (entry.match(/<published>([^<]*)<\/published>/) || [])[1] || "",
    });
  }
  return { name, channelId, videos };
}

interface ChannelFacts {
  id: string | null;
  name: string;
  avatar: string | null;
  banner: string | null;
  handle: string | null;
  subscribers: string;
  videoCount: string;
  description: string;
}

/** What a channel's own page says about it: id, logo, banner, handle, counts, description. */
async function channelFacts(path: string): Promise<ChannelFacts | null> {
  const html = await text(`https://www.youtube.com${path}`);
  if (!html) return null;
  const g = (re: RegExp) => (html.match(re) || [])[1] || "";
  const avatar = g(/<meta property="og:image" content="([^"]+)"/);
  const banner =
    g(/"imageBannerViewModel":\{"image":\{"sources":\[\{"url":"(https:\/\/yt3\.googleusercontent\.com\/[^"]+)"/) ||
    g(/"banner":\{"thumbnails":\[\{"url":"(https:\/\/yt3\.googleusercontent\.com\/[^"]+)"/);
  const handle = g(/"canonicalBaseUrl":"\/(@[\w.-]+)"/) || (path.startsWith("/@") ? path.slice(1).split("/")[0] : "");
  const description = decode(g(/<meta property="og:description" content="([^"]*)"/));
  return {
    id: g(/"externalId":"(UC[\w-]{22})"/) || null,
    name: decode(g(/<meta property="og:title" content="([^"]+)"/)),
    avatar: YT_IMAGE.test(avatar) ? avatar : null,
    banner: banner ? decode(banner) : null,
    handle: handle || null,
    subscribers: g(/"content":"([\d.,]+[KMB]?) subscribers?"/),
    videoCount: g(/"content":"([\d.,]+[KMB]?) videos?"/),
    description: description.length > 180 ? `${description.slice(0, 177).trimEnd()}…` : description,
  };
}

/** The preview for one YouTube link, or null. */
export async function previewFor(url: string): Promise<ChannelPreview | null> {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  // Only YouTube's own hosts are ever fetched.
  if (!/(^|\.)youtube\.com$/.test(u.hostname)) return null;

  const playlist = u.searchParams.get("list");
  if (playlist && /^[\w-]+$/.test(playlist)) {
    const xml = await text(`https://www.youtube.com/feeds/videos.xml?playlist_id=${playlist}`);
    if (!xml) return null;
    const feed = readFeed(xml);
    if (!feed.videos.length) return null;
    // The logo of the channel that owns the playlist.
    const owner = feed.channelId ? await channelFacts(`/channel/${feed.channelId}`) : null;
    return {
      kind: "playlist",
      name: feed.name,
      avatar: owner?.avatar ?? null,
      banner: null,
      handle: owner?.handle ?? null,
      subscribers: "",
      videoCount: "",
      description: "",
      videos: feed.videos,
    };
  }

  // A channel: /@handle, /channel/UC…, /c/name or /user/name.
  const m = u.pathname.match(/^\/(@[\w.-]+|c\/[\w.-]+|user\/[\w.-]+|channel\/UC[\w-]{22})/);
  if (!m) return null;
  const facts = await channelFacts(`/${m[1]}`);
  if (!facts?.id) return null;
  const xml = await text(`https://www.youtube.com/feeds/videos.xml?channel_id=${facts.id}`);
  const feed = xml ? readFeed(xml) : null;
  return {
    kind: "channel",
    name: facts.name || feed?.name || "",
    avatar: facts.avatar,
    banner: facts.banner,
    handle: facts.handle,
    subscribers: facts.subscribers,
    videoCount: facts.videoCount,
    description: facts.description,
    videos: feed?.videos ?? [],
  };
}

/**
 * previewFor, with its small result kept in the server's cache for six hours,
 * so YouTube's large pages are fetched a few times a day, not on every refresh.
 */
export const cachedPreviewFor = unstable_cache(async (url: string) => previewFor(url), ["yt-preview-v2"], { revalidate: 21600 });
