// ─────────────────────────────────────────────────────────────────────────────
// Where the Supabase project is, and its keys.
//
// The browser uses the publishable key (low privilege; row level security
// decides what it may read). The server uses the secret key, which bypasses
// row level security, so it is never sent to the browser.
// ─────────────────────────────────────────────────────────────────────────────

export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");

export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";

/** Server only. The legacy service_role key still works as a fallback. */
export function supabaseSecretKey(): string {
  return process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

/**
 * Headers for a server call to the Data API. New secret keys (sb_secret_…)
 * go in `apikey` only; legacy JWT keys also need the Bearer header.
 */
export function serverApiHeaders(key = supabaseSecretKey()): Record<string, string> {
  return key.startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}
