'use client';

/**
 * What the member pages last loaded (events, your registrations), kept for
 * the visit. Going back to a page shows this copy at once, with no spinner,
 * while the page quietly loads a fresh copy and swaps it in. Keys carry the
 * user's id, and the whole cache is dropped on sign-out.
 */
const store = new Map<string, unknown>();

export function readPageCache<T>(key: string): T | undefined {
  return store.get(key) as T | undefined;
}

export function writePageCache<T>(key: string, value: T): void {
  store.set(key, value);
}

export function clearPageCache(): void {
  store.clear();
}
