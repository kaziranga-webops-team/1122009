// Demo mode: the portal runs on sample data kept in this browser
// (lib/portal/firebase/mockStore.ts), with no sign-in or database. On when
// NEXT_PUBLIC_USE_MOCK_FIREBASE is "true", or when Supabase isn't configured
// and it isn't explicitly "false".
const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

export const isMockMode =
  process.env.NEXT_PUBLIC_USE_MOCK_FIREBASE === "true" ||
  (process.env.NEXT_PUBLIC_USE_MOCK_FIREBASE !== "false" && !supabaseConfigured);
