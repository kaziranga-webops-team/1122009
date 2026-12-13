/** The saved value first, if it is not one of the usual options. */
export const withCurrent = (list: string[], ...current: string[]) =>
  Array.from(new Set([...list, ...current.filter(Boolean)]));

const dayFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const when = (iso?: string) => {
  const t = iso ? new Date(iso) : null;
  return t && Number.isFinite(t.getTime()) ? dayFmt.format(t) : '';
};
