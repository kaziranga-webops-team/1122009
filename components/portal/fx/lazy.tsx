'use client';

/**
 * Lazy wrappers for the heavy / rare FX. Import these (not the source files)
 * at the point of use so their code only loads when they render:
 *
 *   import { LazyRegistrationReceipt } from '@/components/portal/fx/lazy';
 *
 * Each placeholder reserves roughly the right space (no layout shift).
 */

import dynamic from 'next/dynamic';
import React from 'react';

export const LazyRegistrationReceipt = dynamic(() => import('./registration-receipt/RegistrationReceipt'), { ssr: false });

export const LazyPageFlip = dynamic(() => import('./PageFlip'), {
  ssr: false,
  loading: () => <div aria-hidden="true" className="min-h-[22rem] w-full rounded-[6px] bg-surface-sunken" />,
});

export const LazyPullCordThemeToggle = dynamic(() => import('./PullCordThemeToggle'), {
  ssr: false,
  loading: () => <span aria-hidden="true" className="inline-block h-11 w-11" />,
});

export const LazyAccountCard = dynamic(() => import('./account-card/AccountCard'), {
  ssr: false,
  loading: () => <div aria-hidden="true" className="aspect-[1.58] w-full max-w-[22rem] rounded-[10px] bg-surface-sunken" />,
});
