'use client';

import React from 'react';
import { useSafeHtml } from '@/lib/core/safeHtml';

/** An event's description, cleaned of anything but formatting before it is shown. */
export function SafeDescription({ html, className }: { html: string; className?: string }) {
  const safe = useSafeHtml(html);
  return <div className={className} dangerouslySetInnerHTML={safe} />;
}
