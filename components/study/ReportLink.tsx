"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Flag } from "lucide-react";

type Link = { title: string; url: string };

const field =
  "w-full rounded-[10px] border border-[#1c130c]/15 bg-white px-3.5 py-2.5 text-[0.95rem] text-[#1c130c] outline-none transition-colors placeholder:text-[#5e4a35]/60 focus:border-[#2343b8]";

/**
 * "Link out of date?": anyone, signed in or not, can say which link is wrong
 * and, if they know it, where it should point now. The report goes to the
 * house's admins (POST /api/link-reports), who fix it in the portal.
 * With `beside`, the box fills the space under a card in a column of cards.
 */
export default function ReportLink({ page, links, beside = false }: { page: "iitm" | "study"; links: Link[]; beside?: boolean }) {
  const [open, setOpen] = useState(false);
  const [which, setWhich] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [note, setNote] = useState("");
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const first = useRef<HTMLSelectElement>(null);


  const close = () => {
    setOpen(false);
    if (state === "sent") {
      setWhich("");
      setNewUrl("");
      setNote("");
      setState("idle");
    }
  };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const picked = links.find((l) => l.url === which);
    const linkTitle = picked?.title ?? (which === "__other" ? note.slice(0, 80) || "Another link" : "");
    if (!linkTitle) return setError("Choose the link that is out of date.");
    if (newUrl && !/^https?:\/\//i.test(newUrl.trim())) return setError("The new link should start with https://");
    setState("sending");
    try {
      const res = await fetch("/api/link-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page, linkTitle, linkUrl: picked?.url ?? "", newUrl: newUrl.trim(), note, contact }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not send the report.");
      setState("sent");
    } catch (err) {
      setState("idle");
      setError((err as Error).message);
    }
  }

  return (
    <div data-report={open ? "open" : "closed"} className={`border bg-[#fffaf0] ${beside ? "flex grow flex-col rounded-[1.5rem] border-[#1c130c]/15 sm:px-2" : "rounded-[16px] border-[#1c130c]/10"}`}>
      <div className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${beside ? "grow" : ""}`}>
        <p className="flex items-center gap-2 text-[0.9rem] text-[#5e4a35]">
          <Flag size={15} className="shrink-0 text-[#c8102e]" aria-hidden="true" />
          Link out of date? Links change between terms; tell us and we&apos;ll fix it.
        </p>
        <button
          type="button"
          onClick={() => (open ? close() : setOpen(true))}
          aria-expanded={open}
          aria-controls={`report-${page}`}
          className="kz-focus inline-flex items-center gap-1.5 rounded-full border border-[#1c130c]/15 px-4 py-2 text-[0.88rem] font-semibold transition-colors hover:border-[#c8102e]/40 hover:text-[#c8102e]"
        >
          Report it
          <ChevronDown size={15} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`report-${page}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-[#1c130c]/10 px-4 pb-4 pt-4">
              {state === "sent" ? (
                <div className="flex items-center gap-3 py-1">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0f5e48] text-white">
                    <Check size={18} aria-hidden="true" />
                  </span>
                  <p className="text-[0.95rem]">
                    <span className="font-semibold">Thank you.</span> <span className="text-[#5e4a35]">The house admins have it and will fix the link.</span>
                  </p>
                </div>
              ) : (
                <form onSubmit={send} className={`grid gap-4 sm:grid-cols-2 ${beside ? "md:grid-cols-1 lg:grid-cols-2" : ""}`}>
                  <label className="block space-y-1.5">
                    <span className="text-[0.85rem] font-semibold">Which link?</span>
                    <select ref={first} value={which} onChange={(e) => setWhich(e.target.value)} className={field} required>
                      <option value="" disabled>
                        Choose a link
                      </option>
                      {links.map((l) => (
                        <option key={l.url} value={l.url}>
                          {l.title}
                        </option>
                      ))}
                      <option value="__other">Something else (describe it below)</option>
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-[0.85rem] font-semibold">
                      The new link <span className="font-normal text-[#5e4a35]">(if you know it)</span>
                    </span>
                    <input type="url" inputMode="url" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="https://" className={field} />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-[0.85rem] font-semibold">
                      What&apos;s wrong <span className="font-normal text-[#5e4a35]">(optional)</span>
                    </span>
                    <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={600} placeholder="e.g. it opens last term's syllabus" className={field} />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-[0.85rem] font-semibold">
                      Your email <span className="font-normal text-[#5e4a35]">(optional)</span>
                    </span>
                    <input type="email" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="you@ds.study.iitm.ac.in" className={field} />
                  </label>

                  <div className="flex flex-wrap items-center justify-end gap-2 sm:col-span-full">
                    {error && <p className="mr-auto text-[0.88rem] font-semibold text-[#c8102e]">{error}</p>}
                    <button type="button" onClick={close} className="kz-focus rounded-full px-4 py-2.5 text-[0.9rem] font-semibold text-[#5e4a35] hover:bg-[#1c130c]/5">
                      Cancel
                    </button>
                    <button type="submit" disabled={state === "sending"} className="kz-focus rounded-full bg-[#c8102e] px-5 py-2.5 text-[0.9rem] font-semibold text-white transition-opacity disabled:opacity-60">
                      {state === "sending" ? "Sending…" : "Send report"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
