import type { mockStore as RealStore } from './mockStore';

/**
 * What the live site gets in place of the demo store (next.config.mjs swaps
 * the import unless demo mode is on), so the sample people and events are not
 * downloaded by every visitor. All use of it sits behind `isMockMode`; one
 * that does not fails here, by name, instead of showing sample data.
 */
export const mockStore = new Proxy({} as typeof RealStore, {
  get(_, name) {
    throw new Error(`The demo store is off, but something asked it for "${String(name)}". Check isMockMode first.`);
  },
});
