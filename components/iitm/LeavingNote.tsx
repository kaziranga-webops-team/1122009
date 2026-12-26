"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useScrollLock } from "@/lib/core/scrollLock";
import { external } from "@/lib/study/iitmCopy";

/** Where a click is about to take someone off this site; null for our own pages, email addresses, and clicks that already ask for a new tab. */
function leavingFor(e: MouseEvent): HTMLAnchorElement | null {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
  return a && a.protocol.startsWith("http") && a.origin !== window.location.origin ? a : null;
}

/** Says so before a link leaves the site. Give `onClickCapture` to the part of the page that holds the links, and show `note` beside it. */
export function useLeavingNote() {
  const [from, setFrom] = useState<HTMLAnchorElement | null>(null);
  const onClickCapture = (e: MouseEvent) => {
    const a = leavingFor(e);
    if (!a) return;
    e.preventDefault();
    setFrom(a);
  };
  const close = () => {
    setFrom(null);
    // Back to the link they pressed, once the note is gone: nothing behind an open dialog can take focus.
    setTimeout(() => from?.focus({ preventScroll: true }));
  };
  return { onClickCapture, note: from && <LeavingNote key={from.href} url={from.href} onClose={close} /> };
}

/**
 * A small note in the middle, with the page blurred behind it: which site is
 * next, and the choice to stay. The browser's own dialog keeps the keyboard
 * inside it; Escape or a press outside stays here too.
 */
function LeavingNote({ url, onClose }: { url: string; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  useScrollLock(true);
  useEffect(() => box.current?.showModal(), []);

  return (
    <dialog
      ref={box}
      onClose={onClose}
      onClick={(e) => e.target === box.current && onClose()}
      aria-labelledby="leaving-title"
      aria-describedby="leaving-site"
      className="kz-leaving kz-pop kz-font m-auto w-[min(23rem,calc(100vw-2rem))] rounded-[14px] border border-[#1c130c]/20 bg-[#fffaf0] text-[#1c130c] shadow-[0_24px_44px_-18px_rgba(28,19,12,0.55)]"
    >
      <div className="p-5">
        <p id="leaving-title" className="font-semibold leading-snug">
          You&rsquo;re leaving Kaziranga House
        </p>
        <p id="leaving-site" className="mt-1 text-[0.95rem] leading-snug text-[#5e4a35]">
          <span className="break-words font-semibold text-[#2343b8]">{new URL(url).hostname.replace(/^www\./, "")}</span> will open in a new tab.
        </p>
        <div className="mt-3.5 flex gap-2">
          {/* closed a moment later, so the click is through before the link goes */}
          <a autoFocus href={url} {...external(url)} onClick={() => setTimeout(onClose)} className="kz-focus inline-flex h-11 flex-1 items-center justify-center rounded-[10px] bg-[#2343b8] px-4 text-[0.95rem] font-semibold text-[#f5e9cf] transition-colors hover:bg-[#1b3591]">
            Open
          </a>
          <button type="button" onClick={onClose} className="kz-focus h-11 flex-1 rounded-[10px] border border-[#1c130c]/25 px-4 text-[0.95rem] font-semibold transition-colors hover:border-[#1c130c]">
            Stay here
          </button>
        </div>
      </div>
    </dialog>
  );
}
