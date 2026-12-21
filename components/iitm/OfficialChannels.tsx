"use client";

import { ArrowUpRight, Youtube } from "lucide-react";
import { useFeed } from "@/lib/core/feeds";
import CdnImage from "@/components/shared/CdnImage";
import type { OfficialChannel } from "@/lib/study/officialChannels";
import type { ChannelPreview } from "@/lib/media/youtubePreview";

type Row = OfficialChannel & { preview: ChannelPreview | null };

/**
 * IIT Madras's own YouTube channels for the BS programmes, each shown the way
 * YouTube heads a channel page: its banner, its logo, its name and handle,
 * how many subscribers and videos, and a line about it, six to a grid.
 * Details come from /api/official-channels
 * (cached on the server); a channel YouTube did not answer for still shows
 * its programme and link.
 */
export default function OfficialChannels() {
  const rows = useFeed<Row[]>("/api/official-channels");

  return (
    <section aria-labelledby="official-youtube" className="space-y-4">
      <div>
        <h2 id="official-youtube" className="kz-serif text-[1.7rem] leading-tight">
          Official YouTube
        </h2>
        <p className="mt-1 max-w-2xl text-[0.98rem] text-[#5e4a35]">IIT Madras&apos;s own channels for each programme: live sessions, lectures, orientations and student stories.</p>
      </div>

      {/* Six channels: three to a row on laptops, two on tablets, one on phones. */}
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(rows ?? Array.from({ length: 6 }, () => null)).map((row, i) => (
          <li key={row?.url ?? i}>
            {row ? <ChannelHeader row={row} /> : <div aria-hidden="true" className="h-60 animate-pulse rounded-[1.5rem] bg-[#ebd9b2]" />}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** YouTube's mark on red, where a channel has no logo or it would not load. */
function LogoFallback() {
  return (
    <span aria-hidden="true" className="relative z-[1] -mt-8 grid h-[4.5rem] w-[4.5rem] shrink-0 place-items-center rounded-full border-4 border-[#fffaf0] bg-[#c8102e] text-white">
      <Youtube size={26} />
    </span>
  );
}

function ChannelHeader({ row }: { row: Row }) {
  const p = row.preview;
  const name = p?.name || row.url.split("/@")[1] || "YouTube channel";
  const facts = [p?.handle, p?.subscribers && `${p.subscribers} subscribers`, p?.videoCount && `${p.videoCount} videos`].filter(Boolean).join(" · ");

  return (
    <a
      href={row.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${name}, ${row.programme}, on YouTube (opens a new tab)`}
      className="kz-focus group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-[#1c130c]/10 bg-[#fffaf0] shadow-[0_14px_30px_-26px_rgba(28,19,12,0.55)] transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-[#2343b8]/40"
    >
      {/* The channel's banner, as on its YouTube page; the house's cobalt where it has none. */}
      <div aria-hidden="true" className="relative aspect-[4/1] overflow-hidden bg-[#2343b8]">
        {p?.banner && (
          <CdnImage src={p.banner} width={1060} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]" />
        )}
      </div>

      <div className="flex flex-1 gap-4 px-4 pb-4">
        {/* The logo, lifted over the banner's edge. */}
        {p?.avatar ? (
          <CdnImage
            src={p.avatar}
            width={160}
            fallback={<LogoFallback />}
            className="relative z-[1] -mt-8 h-[4.5rem] w-[4.5rem] shrink-0 rounded-full border-4 border-[#fffaf0] bg-[#fffaf0] object-cover shadow-[0_4px_12px_-6px_rgba(28,19,12,0.5)]"
          />
        ) : (
          <LogoFallback />
        )}

        <div className="min-w-0 flex-1 pt-2.5">
          <h3 className="kz-serif text-[1.2rem] leading-tight text-[#1c130c]">{name}</h3>
          {facts && <p className="mt-1 truncate text-[0.84rem] text-[#5e4a35]">{facts}</p>}
          <p className="mt-1.5 line-clamp-2 text-[0.9rem] leading-snug text-[#1c130c]/80">{p?.description || row.programme}</p>
          <span className="mt-3 inline-flex items-center gap-1 text-[0.88rem] font-bold text-[#2343b8] group-hover:underline">
            Open channel <ArrowUpRight size={15} className="kz-whoosh" aria-hidden="true" />
          </span>
        </div>
      </div>
    </a>
  );
}
