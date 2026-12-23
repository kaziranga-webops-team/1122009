'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import type { InAppBrowser } from '@/lib/auth/inAppBrowser';

/**
 * Shown in place of the Google button when this page is open inside another
 * app (a link tapped in Instagram, say), where Google refuses to sign in.
 */
export function OpenInBrowser({ inApp, onContinue }: { inApp: InAppBrowser; onContinue: () => void }) {
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      // Some of these browsers refuse the clipboard: show the link to hold and copy.
      setShowLink(true);
    }
  };

  return (
    <div className="mt-6 text-[0.95rem] leading-snug">
      <p className="font-semibold">Open this page in your browser first</p>
      <p className="mt-1 text-[#5e4a35]">
        Google does not allow signing in inside {inApp.app ?? 'another app'}.{' '}
        {inApp.openHref ? 'One tap takes you out.' : 'Open the menu at the top or bottom of the screen and choose “Open in browser”, or copy the link.'}
      </p>
      {inApp.openHref && (
        <a href={inApp.openHref} className="kz-btn kz-btn--red kz-focus mt-5 w-full justify-center">
          <ExternalLink size={17} aria-hidden /> Open in my browser
        </a>
      )}
      <button type="button" onClick={() => void copy()} className="kz-btn kz-btn--outline kz-focus mt-3 w-full justify-center">
        {copied ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />}
        <span aria-live="polite">{copied ? 'Link copied' : 'Copy the link'}</span>
      </button>
      {showLink && <p className="mt-3 select-all break-all rounded-lg bg-[#1c130c]/[0.06] p-3 text-[0.85rem]">{window.location.href}</p>}
      <button type="button" onClick={onContinue} className="kz-focus mt-2 min-h-11 w-full text-[0.9rem] text-[#5e4a35] underline underline-offset-2">
        Try signing in here anyway
      </button>
    </div>
  );
}
