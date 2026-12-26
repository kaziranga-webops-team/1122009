'use client';

/**
 * Toasts as a Kaziranga-post notification stack.
 *
 * The API is unchanged: `useToast()` returns { toast, success, error, dismiss }
 * and tones are success / error / warning / info. What changed is the look and
 * feel (see components/portal/fx/notification-stack/):
 *  - each toast is an inland-letter chit: gamosa edge, postmarked tone stamp
 *    with an animated icon, Akasha label, Mukta message
 *  - toasts stack newest-in-front with two peeking behind; hover / focus fans
 *    them out, and every auto-dismiss timer pauses meanwhile
 *  - swipe or flick a chit sideways to dismiss (or press Delete on it)
 *  - phones: bottom, above the bottom nav (safe-area aware); sm and up: top-right
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import dynamic from 'next/dynamic';
import type { StackNotice } from '@/components/portal/fx/notification-stack/types';

const loadStack = () => import('@/components/portal/ui/ToastStack');
const ToastStack = dynamic(loadStack, { ssr: false });

type ToastTone = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastContextValue {
  /** Show a toast. Returns its id so it can be dismissed early. */
  toast: (t: Omit<Toast, 'id'>) => string;
  success: (title: string, description?: string) => string;
  error: (title: string, description?: string) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DURATION_MS = 5000;
/** Errors stay a little longer: they usually need reading. */
const ERROR_DURATION_MS = 7000;
/** At most three on screen at once; older ones are dropped from the stack. */
const MAX_TOASTS = 3;

interface Timer {
  handle: number | null;
  remaining: number;
  startedAt: number;
}

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  /** Newest first. */
  const [toasts, setToasts] = useState<(Toast & { createdAt: number })[]>([]);
  const timers = useRef(new Map<string, Timer>());
  const paused = useRef(false);
  /** The stack is drawn from the first toast on, and stays so the last one can leave properly. */
  const [used, setUsed] = useState(false);

  const clearTimer = (id: string) => {
    const t = timers.current.get(id);
    if (t?.handle != null) window.clearTimeout(t.handle);
    timers.current.delete(id);
  };

  const dismiss = useCallback((id: string) => {
    clearTimer(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const startTimer = useCallback(
    (id: string) => {
      const t = timers.current.get(id);
      if (!t || paused.current) return;
      if (t.handle != null) window.clearTimeout(t.handle);
      t.startedAt = Date.now();
      t.handle = window.setTimeout(() => dismiss(id), Math.max(t.remaining, 400));
    },
    [dismiss]
  );

  const toast = useCallback(
    (t: Omit<Toast, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      timers.current.set(id, {
        handle: null,
        remaining: t.tone === 'error' ? ERROR_DURATION_MS : DURATION_MS,
        startedAt: Date.now(),
      });
      setUsed(true);
      setToasts((prev) => {
        const next = [{ ...t, id, createdAt: Date.now() }, ...prev];
        for (const dropped of next.slice(MAX_TOASTS)) clearTimer(dropped.id);
        return next.slice(0, MAX_TOASTS);
      });
      startTimer(id);
      return id;
    },
    [startTimer]
  );

  /** Hover / focus / drag on the stack: pause every timer; resume after. */
  const onActiveChange = useCallback(
    (active: boolean) => {
      paused.current = active;
      const now = Date.now();
      timers.current.forEach((t, id) => {
        if (active) {
          if (t.handle != null) {
            window.clearTimeout(t.handle);
            t.handle = null;
            t.remaining -= now - t.startedAt;
          }
        } else {
          startTimer(id);
        }
      });
    },
    [startTimer]
  );

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((t) => t.handle != null && window.clearTimeout(t.handle));
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      dismiss,
      success: (title, description) => toast({ tone: 'success', title, description }),
      error: (title, description) => toast({ tone: 'error', title, description }),
    }),
    [toast, dismiss]
  );

  const notices = useMemo<StackNotice[]>(
    () =>
      toasts.map((t) => ({
        id: t.id,
        tone: t.tone,
        title: t.title,
        description: t.description,
        time: 'now',
      })),
    [toasts]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Phones: just above the floating tab bar (its top edge is 4.75rem up),
          in thumb reach for a swipe; top-right from sm up. */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed z-[100]
          inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))]
          sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-[calc(var(--navbar-height)+1rem)]
          sm:w-[23rem]"
      >
        <div className="pointer-events-auto">
          {used && <ToastStack notices={notices} onDismiss={dismiss} onActiveChange={onActiveChange} />}
        </div>
      </div>
    </ToastContext.Provider>
  );
};

const NO_OP_TOAST: ToastContextValue = {
  toast: () => '',
  success: () => '',
  error: () => '',
  dismiss: () => {},
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  // A screen that can show a toast fetches it early, so the first one is there
  // at once, even if what it says is that the connection dropped.
  useEffect(() => void loadStack().catch(() => {}), []);
  if (!ctx) return NO_OP_TOAST;
  return ctx;
}
