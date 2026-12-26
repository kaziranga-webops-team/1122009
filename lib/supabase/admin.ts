import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL, supabaseSecretKey } from "@/lib/supabase/env";

let client: SupabaseClient | null = null;

/** Every call gives up after this long, so a stuck database fails plainly instead of hanging the request. */
const TIMEOUT_MS = 10_000;

/** Why the server cannot reach Supabase, when it cannot; shown in 503s. */
export function adminConfigError(): string | null {
  if (!SUPABASE_URL) return "NEXT_PUBLIC_SUPABASE_URL is not set.";
  if (!supabaseSecretKey()) return "SUPABASE_SECRET_KEY is not set.";
  return null;
}

/**
 * The server's Supabase client, with the secret key: it bypasses row level
 * security, so routes using it must check who is asking themselves (see
 * lib/portal/apiAuth.ts). Never import this into browser code.
 */
export function supabaseAdmin(): SupabaseClient {
  if (!client) {
    const why = adminConfigError();
    if (why) throw new Error(why);
    client = createClient(SUPABASE_URL, supabaseSecretKey(), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      db: { timeout: TIMEOUT_MS },
      global: { fetch: (url, init) => fetch(url, { ...init, signal: init?.signal ?? AbortSignal.timeout(TIMEOUT_MS) }) },
    });
  }
  return client;
}
