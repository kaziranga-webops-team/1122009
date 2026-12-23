'use client';

import { ExternalLink, FileText } from 'lucide-react';
import { cn } from '@/lib/core/utils';

/**
 * The rulebook, made hard to miss: a marigold slip (the main website's
 * ticket stock) with an ink signboard button. In the event ticket's stub it
 * sits right before Register; at the top of the registration form it can
 * ask for a tick ("I've read the rulebook") before registering.
 */
export function RulebookCard({
  href,
  compact = false,
  confirm,
  className,
}: {
  href: string;
  /** One line, for the ticket's stub. */
  compact?: boolean;
  /** In the registration form: a required tick under the button. */
  confirm?: { checked: boolean; onChange: (v: boolean) => void };
  className?: string;
}) {
  return (
    <div className={cn('rounded-[14px] border border-[#1c130c]/10 bg-[#f6c453] text-[#1c130c]', compact ? 'p-3' : 'p-4 sm:p-5', className)}>
      <div className="flex flex-wrap items-center gap-3">
        <span className={cn('grid shrink-0 place-items-center rounded-[8px] bg-[#1c130c] text-[#f6c453]', compact ? 'h-9 w-9' : 'h-11 w-11')} aria-hidden>
          <FileText className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
        </span>
        <div className={cn('min-w-0 flex-1', compact ? 'basis-0' : 'basis-[11rem]')}>
          <p className={cn('kz-serif leading-tight', compact ? 'text-[1.05rem]' : 'text-[1.2rem]')}>Read the rulebook first</p>
          <p className="mt-0.5 text-[0.8125rem] leading-snug text-[#1c130c]/75">The rules, the rounds and how it is judged.</p>
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={cn('kz-btn kz-btn--sm kz-btn--ink kz-focus justify-center', compact ? 'w-full' : 'max-sm:w-full')}
        >
          Open rulebook
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
      </div>

      {confirm && (
        <label className="mt-3 flex cursor-pointer items-center gap-2.5 border-t border-dashed border-[#1c130c]/25 pt-3 text-[0.9rem] font-semibold">
          <input
            type="checkbox"
            required
            checked={confirm.checked}
            onChange={(e) => confirm.onChange(e.target.checked)}
            className="h-5 w-5 accent-[#1c130c]"
          />
          I&rsquo;ve read the rulebook
        </label>
      )}
    </div>
  );
}
