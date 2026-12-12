'use client';

import { ExternalLink } from 'lucide-react';
import { Badge } from '@/components/portal/ui/Badge';
import { YouTubePreview, youtubeFallbackCover } from '@/components/portal/admin/YouTubePreview';
import { youtubeId } from '@/lib/media/youtube';
import { tenureLabel } from '@/lib/council/council';
import type { FieldConfig } from '@/lib/portal/contentFields';
import type { ContentRow } from '@/lib/portal/contentClient';
import { hostOf, isPictureField, showDate, showDateTime, tenureOfRow } from './utils';

/** One cell of a row that is not being edited. */
export function CellValue({
  field: f,
  row,
  isCouncil,
  badgeColumns,
  headline,
}: {
  field: FieldConfig;
  row: ContentRow;
  isCouncil: boolean;
  badgeColumns: Set<string>;
  headline: string;
}) {
  const value = row[f.name];
  if (f.type === 'boolean') {
    return (
      <Badge tone={value ? 'live' : 'neutral'} size="sm">
        {value ? 'Yes' : 'No'}
      </Badge>
    );
  }
  if (isCouncil && f.name === 'tenure') return <span className="text-caption text-ink">{tenureLabel(tenureOfRow(row))}</span>;
  if (value === null || value === undefined || value === '') {
    // A session with no cover but a video: the website shows the video's thumbnail.
    const fallback = f.name === 'image_url' ? youtubeFallbackCover(row.youtube_url) : null;
    if (fallback) {
      return (
        <span className="flex items-center gap-2 text-caption text-ink-faint" title="No cover set: the website shows the video's thumbnail">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fallback} alt="" loading="lazy" className="h-9 w-16 shrink-0 rounded-md object-cover opacity-80" />
          From YouTube
        </span>
      );
    }
    return <span className="text-ink-faint">—</span>;
  }
  if (f.type === 'datetime') return <span className="text-caption tabular-nums text-ink">{showDateTime(value)}</span>;
  if (f.type === 'date') return <span className="text-caption tabular-nums text-ink">{showDate(value)}</span>;
  if (isPictureField(f)) {
    return (
      <a href={String(value)} target="_blank" rel="noopener noreferrer" title="Open the picture">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={String(value)} alt="" loading="lazy" className="h-10 w-16 rounded-md object-cover" />
      </a>
    );
  }
  const text = String(value);
  if (youtubeId(text)) return <YouTubePreview url={text} size="cell" />;
  if (/^(https?:|mailto:)/i.test(text)) {
    return (
      <a href={text} target="_blank" rel="noopener noreferrer" title={text} className="inline-flex max-w-full items-center gap-1 text-caption text-brand hover:underline">
        <span className="truncate">{text.startsWith('mailto:') ? text.slice(7) : hostOf(text)}</span>
        <ExternalLink className="h-3 w-3 shrink-0" />
      </a>
    );
  }
  if (badgeColumns.has(f.name)) return <Badge tone="brand" size="sm">{text}</Badge>;
  if (f.name === headline) return <span className="line-clamp-2 font-semibold text-ink" title={text}>{text}</span>;
  return (
    <span className="line-clamp-2 text-caption text-ink-muted" title={text}>
      {text}
    </span>
  );
}
