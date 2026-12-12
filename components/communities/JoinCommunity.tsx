"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Loader2, Lock, LogIn, Users } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import BottomSheet from "@/components/kz/BottomSheet";
import CommunityPatch from "@/components/communities/CommunityPatch";
import { useAuth } from "@/context/AuthContext";
import { auth, isMockMode } from "@/lib/core/firebase";
import { COMMUNITIES, communityBySlug } from "@/lib/communities/communities";
import { ALL_QUESTIONS, checkAnswers, COMMUNITY_QUESTIONS, DECLARATIONS, INTEREST_GROUPS, JOIN_REGIONS, type JoinAnswers, type JoinField } from "@/lib/communities/communityJoin";
import type { CommunityPage, ShownCommunity } from "@/lib/portal/communityPages";
import { loadFeed } from "@/lib/core/feeds";

/** A join request as GET /api/communities/join?mine=1 returns it. */
export interface SavedJoin {
  slug: string;
  createdAt: string;
  updatedAt: string;
  form: { communities?: string[]; name?: string; region?: string; phone?: string; extra?: JoinAnswers["extra"] } | null;
}

/**
 * "Join community": the button and the form behind it.
 *
 * Joining needs a portal sign-in. Signed out, the button goes to the login
 * page and comes back here with ?join=1, which opens the form by itself.
 * Signed in, the form opens over the page, filled from the member's profile.
 * It is the same form on every community's page (all of the house's Google
 * Form questions), with that page's community already ticked.
 */

/** Stands in for a community when the form opens from the communities page: pick any. */
const HOUSE: ShownCommunity = {
  slug: "",
  name: "Kaziranga House",
  focus: "Pick the communities you want",
  line: "",
  group: "ideas",
  Icon: Users,
  bg: "#c8102e",
  ink: "#f5e9cf",
};

/** The form in three short steps. */
const STEPS = [
  { title: "You", heading: "About you", line: "Filled in from your profile. Check it, then pick your communities." },
  { title: "Interests", heading: "Your interests", line: "Answer the parts that fit you. Fill in every part for the communities you picked." },
  { title: "Confirm", heading: "Check and send", line: "One last look, then agree to the house's terms." },
];

/** Which step a field (or its error) belongs to. */
const stepOf = (key: string) => (["name", "region", "phone", "communities"].includes(key) ? 0 : key === "declarations" ? 2 : 1);

const inputCls =
  "h-12 w-full rounded-[12px] border border-[#1c130c]/20 bg-white px-4 text-[1rem] text-[#1c130c] outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-[#5e4a35]/60 focus:border-[#1c130c] focus:shadow-[0_0_0_3px_var(--ring)]";

function Label({ htmlFor, children, optional }: { htmlFor?: string; children: React.ReactNode; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[0.92rem] font-semibold text-[#1c130c]">
      {children}
      {optional && <span className="font-normal text-[#5e4a35]/80"> (optional)</span>}
    </label>
  );
}

function Err({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-[0.85rem] font-medium text-[#c8102e]">
      {text}
    </p>
  );
}

/** A row of pill choices: radio (one) or checkboxes (several). */
function Choices({ field, value, onChange, accent }: { field: JoinField; value: string | string[]; onChange: (v: string | string[]) => void; accent: string }) {
  const multi = field.type === "checkboxes";
  const picked = multi ? (value as string[]) : [value as string];
  const scale = field.type === "scale";
  return (
    <div>
      <div role={multi ? "group" : "radiogroup"} aria-label={field.label} className={scale ? "grid grid-cols-5 gap-2 sm:grid-cols-10" : "flex flex-wrap gap-2"}>
        {field.options!.map((o) => {
          const on = picked.includes(o);
          return (
            <button
              key={o}
              type="button"
              role={multi ? "checkbox" : "radio"}
              aria-checked={on}
              onClick={() => onChange(multi ? (on ? picked.filter((p) => p !== o) : [...picked, o]) : on ? "" : o)}
              className={`kz-focus inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-4 text-[0.92rem] font-semibold transition-colors duration-200 ${
                on ? "border-transparent text-white" : "border-[#1c130c]/20 bg-white text-[#1c130c] hover:border-[#1c130c]/50"
              } ${scale ? "px-0" : ""}`}
              style={on ? { background: accent } : undefined}
            >
              {on && !scale && <Check size={15} aria-hidden="true" />}
              {o}
            </button>
          );
        })}
      </div>
      {field.ends && (
        <div className="mt-1.5 flex justify-between text-[0.8rem] text-[#5e4a35]">
          <span>{field.ends[0]}</span>
          <span>{field.ends[1]}</span>
        </div>
      )}
    </div>
  );
}

export function JoinForm({ c: given, onClose }: { c?: ShownCommunity; onClose: () => void }) {
  const c = given ?? HOUSE;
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
    if (isMockMode || !auth?.currentUser) return;
    let alive = true;
    auth.currentUser
      .getIdToken()
      .then((t) => fetch("/api/communities/join?mine=1", { headers: { Authorization: `Bearer ${t}` } }))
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
        const token = await auth?.currentUser?.getIdToken();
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

  const ring = { ["--ring" as string]: `${accent}33` };

  return (
    <>
      {/* left on laptops: what you are joining and what happens next */}
      <div className="hidden md:sticky md:top-0 md:block md:pt-2">
        <div className="relative overflow-hidden rounded-[16px] p-6 text-center" style={{ background: c.bg, color: c.ink }}>
          <span aria-hidden="true" className="absolute inset-[8px] rounded-[8px] border-[1.5px] border-current opacity-40" />
          <CommunityPatch c={c} size={88} className="relative" />
          <p className="kz-serif relative mt-4 text-[1.6rem] leading-tight">{c.name}</p>
          <p className="relative mt-1 text-[0.95rem] opacity-90">{c.focus}</p>
        </div>
        <ol className="mt-5 hidden space-y-3 text-[0.92rem] text-[#4a3a29] md:block">
          {["Send this form.", "The community's heads look at it.", c.joinUrl ? "Join the WhatsApp group to start." : "They add you to the group."].map((t, i) => (
            <li key={t} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[0.8rem] font-bold text-white" style={{ background: accent }}>
                {i + 1}
              </span>
              {t}
            </li>
          ))}
        </ol>
      </div>

      {state === "sent" ? (
        <div className="flex flex-col items-start pt-6 md:pt-2">
          <span className="grid h-14 w-14 place-items-center rounded-full text-white" style={{ background: "#0f5e48" }}>
            <Check size={28} strokeWidth={2.5} />
          </span>
          <h2 className="kz-serif mt-4 text-[1.9rem] leading-tight">You&apos;re in the queue, {name.split(" ")[0]}</h2>
          <p className="mt-2 text-[1rem] leading-relaxed text-[#4a3a29]">
            {communities.length > 1 ? `Your request went to ${communities.length} communities. ` : `${communityBySlug(communities[0])?.name ?? c.name}'s heads have your request. `}
            {redirect
              ? "Taking you to the WhatsApp group…"
              : communities.some((x) => links[x])
                ? "Join the groups below so you don't miss the next event."
                : "They'll add you to the group soon. You can see and edit your answers in the portal any time."}
          </p>
          <div className="mt-6 flex w-full flex-col gap-2.5 sm:w-auto">
            {communities
              .filter((x) => links[x])
              .map((x) => (
                <a key={x} href={links[x]} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--forest justify-center">
                  <FaWhatsapp size={17} aria-hidden="true" /> {communities.length > 1 ? `${communityBySlug(x)?.name} group` : redirect ? "Open WhatsApp now" : "Join the WhatsApp group"}
                </a>
              ))}
            <div className="flex flex-wrap gap-2.5">
              {redirect && (
                <button type="button" onClick={() => setRedirect(null)} className="kz-btn kz-btn--outline">
                  Stay here
                </button>
              )}
              <a href="/dashboard/communities" className="kz-btn kz-btn--outline">
                My communities
              </a>
              <button type="button" onClick={onClose} className="kz-btn kz-btn--outline">
                Done
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="min-w-0 space-y-5 pt-1 md:pt-2" style={ring}>
          <div>
            {/* phones: a small badge instead of the big card beside the form */}
            <div className="mb-4 flex items-center gap-3 md:hidden">
              <CommunityPatch c={c} size={44} />
              <span className="min-w-0">
                <span className="kz-serif block truncate text-[1.2rem] leading-tight">{c.name}</span>
                <span className="block truncate text-[0.85rem] text-[#5e4a35]">{c.focus}</span>
              </span>
            </div>
            <h2 ref={headingRef} tabIndex={-1} className="kz-serif text-[1.7rem] leading-tight outline-none">
              {STEPS[step].heading}
            </h2>
            <p className="mt-1 text-[0.95rem] text-[#5e4a35]">
              {step === 0 && already ? "You've joined before, so your last answers are filled in. Change anything and send again." : STEPS[step].line}
            </p>
            <p className="mt-4 text-[0.9rem] font-semibold" style={{ color: accent }}>
              Step {step + 1} of 3 · {STEPS[step].title}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden="true">
              {STEPS.map((_, i) => (
                <span key={i} className="h-1.5 rounded-full transition-colors duration-300" style={{ background: i <= step ? accent : "rgba(28,19,12,0.12)" }} />
              ))}
            </div>
          </div>

          {step === 0 && (
          <>

          <div>
            <Label>Email</Label>
            <p className="flex h-12 items-center truncate rounded-[12px] bg-[#1c130c]/[0.05] px-4 text-[1rem] text-[#4a3a29]">{user?.email}</p>
          </div>

          <div>
            <Label htmlFor="join-name">Full name</Label>
            <input id="join-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} aria-describedby="join-name-err" className={inputCls} />
            <Err id="join-name-err" text={errors.name} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor={lockedRegion ? undefined : "join-region"}>
                Region{lockedRegion ? " (from house sheet)" : ""}
              </Label>
              {lockedRegion ? (
                <p className="flex h-12 items-center justify-between gap-2 truncate rounded-[12px] bg-[#1c130c]/[0.05] px-4 text-[1rem] text-[#4a3a29]">
                  <span className="truncate">{lockedRegion}</span>
                  <Lock size={15} className="shrink-0 text-[#5e4a35]/70" aria-hidden="true" />
                </p>
              ) : (
                <select id="join-region" value={region} onChange={(e) => setRegion(e.target.value)} aria-invalid={!!errors.region} aria-describedby="join-region-err" className={`${inputCls} appearance-none bg-[length:16px] bg-[right_1rem_center] bg-no-repeat pr-10`} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231c130c' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>
                  <option value="">Choose</option>
                  {JOIN_REGIONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              )}
              <Err id="join-region-err" text={errors.region} />
            </div>
            <div>
              <Label htmlFor="join-phone">WhatsApp number</Label>
              <input id="join-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" aria-invalid={!!errors.phone} aria-describedby="join-phone-err" className={inputCls} />
              <Err id="join-phone-err" text={errors.phone} />
            </div>
          </div>

          <fieldset className="border-t border-[#1c130c]/10 pt-5">
            <legend className="pt-5 text-[1.05rem] font-semibold text-[#1c130c]">Communities to join</legend>
            <p className="mb-3 mt-0.5 text-[0.92rem] text-[#5e4a35]">Pick as many as you like.</p>
            <div id="join-communities" tabIndex={-1} role="group" aria-label="Communities to join" className="flex flex-wrap gap-2 outline-none">
              {COMMUNITIES.map((o) => {
                const on = communities.includes(o.slug);
                return (
                  <button
                    key={o.slug}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => setCommunities((cs) => (on ? cs.filter((x) => x !== o.slug) : [...cs, o.slug]))}
                    title={o.focus}
                    className={`kz-focus inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-[0.9rem] font-semibold transition-colors duration-200 ${
                      on ? "border-transparent text-white" : "border-[#1c130c]/20 bg-white text-[#1c130c] hover:border-[#1c130c]/45"
                    }`}
                    style={on ? { background: accent } : undefined}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full" style={{ background: o.bg, color: o.ink }}>
                      {on ? <Check size={15} aria-hidden="true" /> : <o.Icon size={15} aria-hidden="true" />}
                    </span>
                    <span className="truncate">{o.name}</span>
                  </button>
                );
              })}
            </div>
            <Err id="join-communities-err" text={errors.communities} />
          </fieldset>

          </>
          )}

          {step === 1 && (
          <div className="space-y-6">
            {groups.map((g) => {
              const forPicked = communities.includes(g.slug);
              return (
                <section
                  key={g.slug}
                  aria-label={g.title}
                  className={`space-y-4 rounded-[16px] border p-3.5 transition-colors sm:p-4 duration-200 ${forPicked ? "border-[#1c130c]/20 bg-white" : "border-[#1c130c]/10 bg-[#1c130c]/[0.02]"}`}
                >
                  <p className="flex items-center justify-between gap-3 text-[0.95rem] font-semibold text-[#1c130c]">
                    {g.title}
                    {forPicked && <span className="rounded-full px-2.5 py-1 text-[0.75rem] font-semibold text-white" style={{ background: accent }}>{communityBySlug(g.slug)?.name}</span>}
                  </p>
                  {(COMMUNITY_QUESTIONS[g.slug] ?? []).map((q) => (
                    <div key={q.id}>
                      <Label htmlFor={q.options ? undefined : `join-${q.id}`}>{q.label}</Label>
                      {q.options ? (
                        <Choices field={q} value={extra[q.id]} accent={accent} onChange={(v) => setExtra((x) => ({ ...x, [q.id]: v }))} />
                      ) : (
                        <input
                          id={`join-${q.id}`}
                          type={q.type === "url" ? "url" : "text"}
                          inputMode={q.type === "url" ? "url" : undefined}
                          value={extra[q.id] as string}
                          placeholder={q.placeholder}
                          onChange={(e) => setExtra((x) => ({ ...x, [q.id]: e.target.value }))}
                          aria-invalid={!!errors[q.id]}
                          className={inputCls}
                        />
                      )}
                      <Err id={`join-${q.id}-err`} text={errors[q.id]} />
                    </div>
                  ))}
                </section>
              );
            })}
          </div>

          )}

          {step === 2 && (
          <>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 rounded-[16px] bg-[#1c130c]/[0.04] p-4 text-[0.92rem] sm:grid-cols-2">
            {[
              ["Name", name],
              ["Region", region],
              ["WhatsApp", phone],
              ["Joining", communities.map((x) => communityBySlug(x)?.name).join(", ")],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-[0.8rem] text-[#5e4a35]">{k}</dt>
                <dd className="truncate font-semibold text-[#1c130c]">{v || "—"}</dd>
              </div>
            ))}
          </dl>
          <fieldset className="space-y-2.5">
            <legend className="mb-2.5 text-[0.92rem] font-semibold text-[#1c130c]">Declaration</legend>
            {DECLARATIONS.map((d, i) => (
              <label
                key={i}
                className={`flex cursor-pointer gap-3 rounded-[12px] border p-3 text-[0.86rem] sm:p-3.5 sm:text-[0.88rem] leading-snug transition-colors duration-200 ${
                  declarations[i] ? "border-[#0f5e48]/40 bg-[#0f5e48]/[0.06]" : "border-[#1c130c]/15 bg-white hover:border-[#1c130c]/35"
                }`}
              >
                <input
                  id={i === 0 ? "join-declarations" : undefined}
                  type="checkbox"
                  checked={declarations[i]}
                  onChange={(e) => setDeclarations((ds) => ds.map((v, j) => (j === i ? e.target.checked : v)))}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#0f5e48]"
                />
                <span className="text-[#4a3a29]">{d}</span>
              </label>
            ))}
            <Err id="join-declarations-err" text={errors.declarations} />
          </fieldset>
          </>
          )}

          {serverError && (
            <p role="alert" className="rounded-[12px] bg-[#c8102e]/[0.08] p-3.5 text-[0.92rem] font-medium text-[#c8102e]">
              {serverError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center">
            {step > 0 && (
              <button type="button" onClick={() => go(step - 1)} className="kz-btn kz-btn--outline w-full justify-center sm:w-auto">
                <ArrowLeft size={16} /> Back
              </button>
            )}
            <button type="submit" disabled={state === "sending"} className="kz-btn kz-btn--red w-full justify-center disabled:opacity-70 sm:w-auto">
              {state === "sending" ? <Loader2 size={17} className="animate-spin" /> : null}
              {step < 2 ? "Next" : state === "sending" ? "Sending" : already ? "Update my answers" : "Send request"}
              {state !== "sending" && <ArrowRight size={16} />}
            </button>
          </div>
        </form>
      )}
    </>
  );
}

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
