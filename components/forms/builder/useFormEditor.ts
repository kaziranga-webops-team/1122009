'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { listMyForms, saveForm, type FormInput } from '@/lib/forms/client';
import type { FormDoc } from '@/lib/forms/types';

export type SaveState = 'saved' | 'saving' | 'unsaved' | 'error';

const inputOf = (f: FormDoc): FormInput => ({ title: f.title, description: f.description, status: f.status, fields: f.fields, settings: f.settings, communitySlug: f.communitySlug });

/**
 * The form being edited. Changes save by themselves a moment after typing
 * stops (no Save button to forget), and the state says so: "Saving…",
 * "Saved", or what went wrong. Status changes (publish, close) save at once.
 */
export function useFormEditor(id: string) {
  const [form, setForm] = useState<FormDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [state, setState] = useState<SaveState>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const latest = useRef<FormDoc | null>(null);

  useEffect(() => {
    let live = true;
    listMyForms()
      .then((forms) => {
        if (!live) return;
        const f = forms.find((x) => x.id === id) ?? null;
        setForm(f);
        latest.current = f;
        if (!f) setLoadError('This form does not exist, or you do not run it.');
      })
      .catch((e: Error) => live && setLoadError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [id]);

  const flush = useCallback(async () => {
    const f = latest.current;
    if (!f) return;
    setState('saving');
    try {
      const saved = await saveForm(f.id, inputOf(f));
      // Keep any edits made while the save was in flight.
      if (latest.current === f) {
        latest.current = saved;
        setForm(saved);
      }
      setState(latest.current === saved ? 'saved' : 'unsaved');
      setSaveError(null);
    } catch (e) {
      setState('error');
      setSaveError((e as Error).message);
    }
  }, []);

  const update = useCallback(
    (patch: Partial<FormDoc>, now = false) => {
      setForm((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...patch };
        latest.current = next;
        return next;
      });
      setState('unsaved');
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, now ? 0 : 700);
    },
    [flush]
  );

  // Leaving with unsaved changes: save on the way out.
  useEffect(
    () => () => {
      if (timer.current) {
        window.clearTimeout(timer.current);
        void flush();
      }
    },
    [flush]
  );

  return { form, loading, loadError, state, saveError, update, retry: flush };
}
