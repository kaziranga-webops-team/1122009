'use client';

import { X as XIcon } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { BODY, SIGN, SOFT_SHADOW, TONE, ToneStamp } from '@/components/portal/fx/shared';
import { WeaveBand } from '@/components/portal/fx/ornament/WeaveBand';
import type { StackNotice } from './types';
import { relativeTime } from './utils';

/* ─── The chit ───────────────────────────────────────────────────────── */

export interface NoticeChitProps {
  notice: StackNotice;
  /** Peeking behind the front chit: hide the content. */
  muted?: boolean;
  /** Controls inside are tabbable. */
  tabbable?: boolean;
  /** Play the stamp icon. */
  playIcon?: boolean;
  /** Show the close (x) button; called when pressed. */
  onClose?: () => void;
  closeLabel?: string;
  className?: string;
}

export function NoticeChit({
  notice,
  muted = false,
  tabbable = true,
  playIcon = false,
  onClose,
  closeLabel = 'Dismiss',
  className,
}: NoticeChitProps) {
  const tone = notice.tone ?? 'info';
  const t = TONE[tone];
  const when = relativeTime(notice.time);
  return (
    <div
      className={cn(
        'relative flex overflow-hidden rounded-[6px] border border-hairline bg-surface-raised text-ink',
        className
      )}
      style={{ boxShadow: SOFT_SHADOW }}
    >
      <WeaveBand kind="gamosa" vertical thickness={9} />
      <div
        className={cn(
          'relative flex min-w-0 flex-1 items-start gap-3.5 py-3 pl-3 pr-10 transition-opacity duration-200',
          muted && 'opacity-0'
        )}
        aria-hidden={muted || undefined}
      >
        {/* lattice watermark on the right, like the printed back of an inland letter */}
        <span className="relative mt-0.5 mr-3 shrink-0">
          <ToneStamp tone={tone} size={36} animate={playIcon} />
        </span>
        <div className="relative min-w-0 flex-1">
          <p className={cn(SIGN, 'flex items-center gap-1.5 text-[0.62rem] leading-none text-ink-muted')}>
            <span
              className="dark:[filter:brightness(1.7)_saturate(0.9)]"
              style={{ color: tone === 'warning' ? 'var(--kz-brass, #9c5d14)' : t.bg }}
            >
              {notice.label ?? t.word}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">Kaziranga post</span>
            {when && <span className="ml-auto shrink-0 pl-1 tabular-nums">{when}</span>}
          </p>
          <p className={cn(BODY, 'mt-1.5 text-[0.9rem] font-semibold leading-snug text-ink')}>{notice.title}</p>
          {notice.description && (
            <div className={cn(BODY, 'mt-0.5 line-clamp-3 text-[0.8rem] leading-snug text-ink-muted')}>
              {notice.description}
            </div>
          )}
          {notice.actions && <div className="mt-2 flex flex-wrap items-center gap-2">{notice.actions}</div>}
        </div>
        {notice.unread && (
          <span
            className="absolute right-3 bottom-3 h-2.5 w-2.5 rounded-full"
            style={{ background: 'var(--kz-red, #c8102e)', boxShadow: 'inset -1px -1px 0 rgb(0 0 0 / 0.25)' }}
            aria-label="Unread"
            role="img"
          />
        )}
      </div>
      {onClose && !muted && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          tabIndex={tabbable ? 0 : -1}
          aria-label={closeLabel}
          className="absolute right-1 top-1 grid h-9 w-9 place-items-center rounded-[8px] text-ink-faint transition-colors hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand))]"
        >
          <XIcon className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
