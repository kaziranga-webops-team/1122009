'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/** A section's heading row: a title and, optionally, one link on the right. */
export const BlockHeader: React.FC<{ title: string; href?: string; linkLabel?: string }> = ({
  title,
  href,
  linkLabel = 'See all',
}) => (
  <div className="flex items-center justify-between gap-3 mb-3">
    <h2 className="font-display font-bold text-[1.0625rem] text-ink">{title}</h2>
    {href && (
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand hover:underline underline-offset-4"
      >
        {linkLabel}
        <ArrowRight className="w-3.5 h-3.5" aria-hidden />
      </Link>
    )}
  </div>
);
