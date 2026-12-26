/** The signed-in member's access token, loading Supabase only when it is asked for: for the public pages. */
export const accessToken = () => import("@/lib/supabase/browser").then((m) => m.accessToken());
