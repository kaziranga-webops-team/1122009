'use client';

import React from 'react';
import { cn } from '@/lib/core/utils';

/**
 * Shared easing. Matches `ease-editorial` in the Tailwind config so CSS
 * transitions and Framer animations feel like one system.
 */
export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

/*
 * The portal keeps motion to a minimum so it stays quick on every device:
 * lists and blocks simply appear (animating each card in turn made long
 * lists stutter on low-end phones), and a page gets one short CSS fade.
 * These keep their old names so screens did not need rewriting.
 */

type Box = { children: React.ReactNode; className?: string };

/** Page-level entrance used by the app shell: a 0.16s fade in CSS. */
export const PageTransition: React.FC<Box> = ({ children, className }) => (
  <div className={cn('ed-page-in', className)}>{children}</div>
);
