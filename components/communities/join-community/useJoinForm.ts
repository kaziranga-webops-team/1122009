"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { isMockMode } from "@/lib/core/mode";
import { accessToken } from "@/lib/supabase/browser";
import { ALL_QUESTIONS, checkAnswers, DECLARATIONS, INTEREST_GROUPS, JOIN_REGIONS, type JoinAnswers } from "@/lib/communities/communityJoin";
import type { CommunityPage, ShownCommunity } from "@/lib/portal/communityPages";
import { loadFeed } from "@/lib/core/feeds";
import type { SavedJoin } from "@/components/communities/join-community/types";
import { stepOf } from "@/components/communities/join-community/utils";

/** Everything the join form holds: the answers, the step, the earlier answers and sending. */
export function useJoinForm(c: ShownCommunity) {
  const { user } = useAuth();
  const [communities, setCommunities] = useState<string[]>(c.slug ? [c.slug] : []);
  // Interest questions for the ticked communities come first; the rest follow.
  const groups = useMemo(
    () => [...INTEREST_GROUPS].sort((a, b) => Number(communities.includes(b.slug)) - Number(communities.includes(a.slug))),
    // order is fixed when the form opens, so ticking does not reshuffle it under the finger
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  // Dark patches (ink) would vanish as an accent on white; use the house red there.
  const accent = c.bg === "#1c130c" || c.bg === "#0a3b2f" ? "#c8102e" : c.bg === "#f6b51e" || c.bg === "#f08a24" ? "#9c5d14" : c.bg;

  const lockedRegion = useMemo(
    () => (JOIN_REGIONS as readonly string[]).find((r) => r.toLowerCase() === (user?.region ?? "").trim().toLowerCase()) ?? "",
    [user?.region]
  );

  const [name, setName] = useState(user?.name ?? "");
  const [region, setRegion] = useState(() => lockedRegion);
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [extra, setExtra] = useState<JoinAnswers["extra"]>(() => Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q.type === "checkboxes" ? [] : ""])));
  const [declarations, setDeclarations] = useState<boolean[]>(DECLARATIONS.map(() => false));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [serverError, setServerError] = useState("");
  const [already, setAlready] = useState(false);
  const [redirect, setRedirect] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // a new step starts at its top, with its heading read out
  const go = (n: number) => {
    setStep(n);
    requestAnimationFrame(() => {
      headingRef.current?.closest(".overflow-y-auto")?.scrollTo({ top: 0, behavior: "smooth" });
      headingRef.current?.focus({ preventScroll: true });
    });
  };

  useEffect(() => {
    if (lockedRegion) setRegion(lockedRegion);
  }, [lockedRegion]);

  useEffect(() => {
    if (!redirect) return;
    const t = setTimeout(() => window.location.assign(redirect), 1800);
    return () => clearTimeout(t);
  }, [redirect]);

  // Their earlier answers, if they have sent this form before: the form opens
  // filled with them (this page's community still ticked), so an edit is quick.
  useEffect(() => {
    if (isMockMode) return;
    let alive = true;
    accessToken()
      .then((t) => (t ? fetch("/api/communities/join?mine=1", { headers: { Authorization: `Bearer ${t}` } }) : Promise.reject()))
      .then((r) => r.json())
      .then((d: { joins?: SavedJoin[] }) => {
        if (!alive || !d.joins?.length) return;
        setAlready(c.slug ? d.joins.some((j) => j.slug === c.slug) : true);
        const f = d.joins.find((j) => j.form)?.form;
        if (!f) return;
        setCommunities(Array.from(new Set([...(f.communities ?? []), ...(c.slug ? [c.slug] : [])])));
        if (f.name) setName(f.name);
        if (!lockedRegion && f.region) setRegion(f.region);
        if (f.phone) setPhone(f.phone);
        if (f.extra) setExtra((x) => ({ ...x, ...f.extra }));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [c.slug, lockedRegion]);

  // WhatsApp group links of every community, for the "you're in" step.
  const [links, setLinks] = useState<Record<string, string>>({});
  useEffect(() => {
    void loadFeed<Record<string, CommunityPage>>("/api/communities").then((p) =>
      setLinks(Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v.joinUrl).map(([k, v]) => [k, v.joinUrl!])))
    );
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const answers: JoinAnswers = { communities, name, region, phone, extra, declarations };
    const all = checkAnswers(answers);
    // Only this step's mistakes stop it; later steps are checked when reached.
    // Step 1 is needed to join; step 2 is all optional, so it never holds anyone up.
    const mine = step === 1 ? {} : Object.fromEntries(Object.entries(all).filter(([k]) => stepOf(k) === step));
    setErrors(mine);
    setServerError("");
    if (Object.keys(mine).length) {
      document.getElementById(`join-${Object.keys(mine)[0]}`)?.focus();
      return;
    }
    if (step < 2) return go(step + 1);
    if (Object.keys(all).length) {
      // a mistake left on an earlier step: go back to it
      const back = Math.min(...Object.keys(all).map(stepOf));
      setErrors(all);
      return go(back);
    }
    setState("sending");
    try {
      if (isMockMode) {
        // Demo mode has no server sign-in: pretend, so the flow can be tried.
        await new Promise((r) => setTimeout(r, 600));
      } else {
        const token = await accessToken();
        if (!token) throw new Error("You are signed out. Sign in again to join.");
        const res = await fetch("/api/communities/join", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify(answers),
        });
        const data = (await res.json().catch(() => ({}))) as { error?: string; detail?: { fields?: Record<string, string> } };
        if (!res.ok) {
          if (data.detail?.fields) setErrors(data.detail.fields);
          throw new Error(data.error || "Could not send your request. Please try again.");
        }
      }
      setState("sent");
      // One group to join: take them straight to WhatsApp after a moment.
      const groups = communities.filter((x) => links[x]);
      if (groups.length === 1) setRedirect(links[groups[0]]);
    } catch (err) {
      setServerError((err as Error).message);
      setState("idle");
    }
  };

  return {
    user,
    communities,
    setCommunities,
    groups,
    accent,
    lockedRegion,
    name,
    setName,
    region,
    setRegion,
    phone,
    setPhone,
    extra,
    setExtra,
    declarations,
    setDeclarations,
    errors,
    state,
    serverError,
    already,
    redirect,
    setRedirect,
    step,
    headingRef,
    go,
    links,
    submit,
  };
}

export type JoinFormState = ReturnType<typeof useJoinForm>;
