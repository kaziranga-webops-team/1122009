'use client';

import { useEffect, useSyncExternalStore } from 'react';

/*
 * One search box for the whole portal. A page with a list of its own (the
 * events page) can claim the top bar's search: while it is on screen, what
 * is typed up there filters that page in place instead of opening the
 * site-wide results, and the box says what it searches. The page lets go
 * when it unmounts, and the query is cleared, so it never leaks to the
 * next page.
 */

type State = { placeholder: string | null; query: string };

let state: State = { placeholder: null, query: '' };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER: State = { placeholder: null, query: '' };

export function setPageQuery(query: string) {
  if (state.query === query) return;
  state = { ...state, query };
  emit();
}

/** For the top bar: is a page searching through it right now, and for what. */
export function usePageSearchState(): State {
  return useSyncExternalStore(subscribe, () => state, () => SERVER);
}

/**
 * For a page: claim the top bar's search while mounted, with the words the
 * box should show (e.g. "Search events"). Returns what has been typed.
 */
export function usePageSearch(placeholder: string): string {
  useEffect(() => {
    state = { placeholder, query: '' };
    emit();
    return () => {
      state = { placeholder: null, query: '' };
      emit();
    };
  }, [placeholder]);
  return usePageSearchState().query;
}
