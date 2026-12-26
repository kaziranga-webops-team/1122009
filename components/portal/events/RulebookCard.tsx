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
  slim = false,
  confirm,
  className,
}: {
  href: string;
  /** One line, for the ticket's stub. */
  compact?: boolean;
  /** In the registration form: the title and a small Open button on one line. */
  slim?: boolean;
  /** In the registration form: a required tick under the button. */
  confirm?: { checked: boolean; onChange: (v: boolean) => void };
  className?: string;
}) {
  return (
    <div className={cn('rounded-[14px] border border-[#1c130c]/10 bg-[#f6c453] text-[#1c130c]', compact || slim ? 'p-3.5' : 'p-4 sm:p-5', className)}>
      <div className={cn('flex items-center gap-3', !slim && 'flex-wrap')}>
        <span className={cn('grid shrink-0 place-items-center rounded-[8px] bg-[#1c130c] text-[#f6c453]', compact || slim ? 'h-9 w-9' : 'h-11 w-11')} aria-hidden>
          <FileText className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
        </span>
        <div className={cn('min-w-0 flex-1', compact || slim ? 'basis-0' : 'basis-[11rem]')}>
          <p className={cn('kz-serif leading-tight', compact || slim ? 'text-[1.05rem]' : 'text-[1.2rem]')}>Read the rulebook first</p>
          {!slim && <p className="mt-0.5 text-[0.8125rem] leading-snug text-[#1c130c]/75">The rules, the rounds and how it is judged.</p>}
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={slim ? 'Open the rulebook' : undefined}
          className={cn('kz-btn kz-btn--sm kz-btn--ink kz-focus justify-center', slim ? 'shrink-0' : compact ? 'w-full' : 'max-sm:w-full')}
        >
          {slim ? 'Open' : 'Open rulebook'}
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
      </div>

      {confirm && (
        <label className="mt-2.5 flex min-h-11 cursor-pointer items-center gap-3 border-t border-[#1c130c]/20 pt-2 text-[0.9375rem] font-semibold">
          <input
            type="checkbox"
            required
            checked={confirm.checked}
            onChange={(e) => confirm.onChange(e.target.checked)}
            className="ed-tick ed-tick--slip"
          />
          I&rsquo;ve read the rulebook
        </label>
      )}
    </div>
  );
}
