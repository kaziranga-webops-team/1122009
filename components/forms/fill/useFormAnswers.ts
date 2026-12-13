'use client';

import { useEffect, useRef, useState } from 'react';
import type { AnswerValue, Answers, FormDoc, PrefillKey } from '@/lib/forms/types';
import type { UserProfile } from '@/types/portal';

/** What each prefill key reads from the member's profile. */
function fromProfile(user: UserProfile | null, key: PrefillKey): string {
  if (!user) return '';
  switch (key) {
    case 'name':
      return user.name || '';
    case 'email':
      return user.email || '';
    case 'phone':
      return (user.phone || '').replace(/^\+91\s*/, '');
    case 'region':
      return user.region || '';
    case 'roll':
      return (user.email || '').split('@')[0].toUpperCase();
  }
}

/**
 * The answers being filled in. Starts from a saved draft (closing the tab
 * loses nothing) or the member's profile for prefilled questions, and keeps
 * the draft in this browser as they type. Cleared once the response is sent.
 */
export function useFormAnswers(form: FormDoc | null, user: UserProfile | null) {
  const key = form ? `kz-form-draft:${form.id}` : '';
  const [answers, setAnswers] = useState<Answers>({});
  const [restored, setRestored] = useState(false);
  const [prefilled, setPrefilled] = useState<Set<string>>(new Set());
  const ready = useRef(false);
  const startRef = useRef<Answers>({});

  useEffect(() => {
    if (!form || ready.current) return;
    ready.current = true;
    let draft: Answers | null = null;
    try {
      draft = JSON.parse(localStorage.getItem(key) || 'null');
    } catch {}
    const start: Answers = {};
    const fromMe = new Set<string>();
    for (const f of form.fields) {
      if (f.prefill) {
        const v = fromProfile(user, f.prefill);
        if (v) {
          start[f.id] = v;
          fromMe.add(f.id);
        }
      }
    }
    if (draft && Object.keys(draft).length) {
      setAnswers({ ...start, ...draft });
      setRestored(true);
    } else setAnswers(start);
    startRef.current = start;
    setPrefilled(fromMe);
  }, [form, key, user]);

  const set = (id: string, v: AnswerValue) => {
    setAnswers((prev) => {
      const next = { ...prev, [id]: v };
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clear = () => {
    try {
      localStorage.removeItem(key);
    } catch {}
  };

  /** "Clear form": back to only the profile answers, and the draft forgotten. */
  const reset = () => {
    clear();
    setAnswers({ ...startRef.current });
    setRestored(false);
  };

  return { answers, set, clear, reset, restored, prefilled };
}
