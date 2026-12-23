/** Ten digits, with or without a country code in front. */
export const PHONE_RE = /^(\+\d{1,3}[- ]?)?\d{10}$/;

/**
 * People type numbers the way they say them: "98765 43210", "098765-43210",
 * "+91 98765 43210". This keeps the digits (and a country code) and drops the
 * rest, so none of those is turned away.
 */
export function cleanPhone(raw: string): string {
  const compact = raw.trim().replace(/[\s().-]/g, '');
  if (/^0\d{10}$/.test(compact)) return compact.slice(1);
  if (/^(0091|91)\d{10}$/.test(compact)) return `+91${compact.slice(-10)}`;
  return compact;
}
