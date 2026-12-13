'use client';

import { useEffect, useRef, useState } from 'react';
import { useTransform } from 'framer-motion';
import { useTear } from '@/components/portal/fx/TearButton';
import type { Phase } from './types';

/**
 * The receipt's run: printing → stamping → ready (tear the stub) → torn →
 * done. Also moves focus at each step, locks page scroll while open, and
 * makes Escape skip to the end (and close from the end).
 */
export function useReceiptFlow({ open, reduce, onDone }: { open: boolean; reduce: boolean; onDone: () => void }) {
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<Phase>('printing');
  const [burst, setBurst] = useState(0);
  const doneRef = useRef<HTMLButtonElement>(null);
  const stubRef = useRef<HTMLDivElement>(null);

  const { progress, bind, reset } = useTear({
    axis: { x: 0.35, y: 0.94 },
    distance: 80,
    disabled: phase !== 'ready',
    onTorn: () => {
      setBurst((b) => b + 1);
      setPhase('torn');
    },
  });
  const stubRotate = useTransform(progress, [0, 1], [0, -13]);
  const stubY = useTransform(progress, [0, 1], [0, 8]);

  useEffect(() => setMounted(true), []);

  // Fresh run each time it opens.
  useEffect(() => {
    if (!open) return;
    reset();
    setBurst(0);
    setPhase(reduce ? 'done' : 'printing');
  }, [open, reduce, reset]);

  // Torn → "You're in!" after the stub has fallen.
  useEffect(() => {
    if (phase !== 'torn') return;
    const id = window.setTimeout(() => setPhase('done'), 420);
    return () => window.clearTimeout(id);
  }, [phase]);

  // Stamp → ready.
  useEffect(() => {
    if (phase !== 'stamping') return;
    const id = window.setTimeout(() => setPhase('ready'), 280);
    return () => window.clearTimeout(id);
  }, [phase]);

  // Focus: the stub when ready, Done at the end.
  useEffect(() => {
    if (phase === 'ready') stubRef.current?.focus({ preventScroll: true });
    if (phase === 'done') window.setTimeout(() => { doneRef.current?.focus({ preventScroll: true }); doneRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
  }, [phase]);

  // Lock page scroll; Escape skips, then closes.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      setPhase((p) => {
        if (p === 'done') {
          onDone();
          return p;
        }
        return 'done';
      });
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onDone]);

  return { mounted, phase, setPhase, burst, doneRef, stubRef, bind, stubRotate, stubY };
}
