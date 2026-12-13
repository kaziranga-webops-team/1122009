"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { ArrowUpRight, LogIn } from "lucide-react";
import BottomSheet from "@/components/kz/BottomSheet";
import { useAuth } from "@/context/AuthContext";
import type { ShownCommunity } from "@/lib/portal/communityPages";
import { JoinForm } from "@/components/communities/join-community/JoinForm";

/**
 * "Join community": the button and the form behind it.
 *
 * Joining needs a portal sign-in. Signed out, the button goes to the login
 * page and comes back here with ?join=1, which opens the form by itself.
 * Signed in, the form opens over the page, filled from the member's profile.
 * It is the same form on every community's page (all of the house's Google
 * Form questions), with that page's community already ticked.
 */

/** The page's main button, and the form it opens. */
export default function JoinCommunity({ c, className = "", tone }: { c?: ShownCommunity; className?: string; tone?: { bg: string; ink: string } }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  const start = () => {
    if (user) return setOpen(true);
    // back here after signing in, with the form opening by itself
    router.push(`/login?redirect=${encodeURIComponent(`${pathname}?join=1`)}`);
  };

  // ?join=1 (a card's Join button, or back from the login page): open the form.
  useEffect(() => {
    if (params.get("join") !== "1" || loading) return;
    // Signed out (e.g. from a card's Join button): log in first, then come back here.
    if (!user) return router.push(`/login?redirect=${encodeURIComponent(`${pathname}?join=1`)}`);
    setOpen(true);
    router.replace(pathname, { scroll: false });
  }, [params, user, loading, pathname, router]);

  return (
    <>
      <button
        type="button"
        onClick={start}
        disabled={loading}
        // on a community's own colour the button takes the opposite colour (lib/core/contrastCta.ts)
        className={`kz-btn ${tone ? "shadow-[0_10px_24px_-12px_rgba(0,0,0,0.55)] hover:brightness-105" : "kz-btn--red"} ${className}`}
        style={tone ? { background: tone.bg, color: tone.ink } : undefined}
      >
        {user || loading ? null : <LogIn size={16} aria-hidden="true" />}
        Join community
        {user && <ArrowUpRight size={16} aria-hidden="true" />}
      </button>
      <AnimatePresence>{open && <BottomSheet label={c ? `Join ${c.name}` : "Join communities"} onClose={close}>{<JoinForm c={c} onClose={close} />}</BottomSheet>}</AnimatePresence>
    </>
  );
}
