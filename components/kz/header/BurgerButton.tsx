"use client";

import type { Dispatch, RefObject, SetStateAction } from "react";

/** Below laptop width: opens and closes the full-screen menu; its two bars turn into a cross. */
export default function BurgerButton({
  burgerRef,
  sheet,
  setSheet,
}: {
  burgerRef: RefObject<HTMLButtonElement | null>;
  sheet: boolean;
  setSheet: Dispatch<SetStateAction<boolean>>;
}) {
  return (
    <button
      ref={burgerRef}
      type="button"
      aria-label={sheet ? "Close menu" : "Open menu"}
      aria-expanded={sheet}
      aria-controls="kz-menu"
      onClick={() => setSheet((v) => !v)}
      className={`kz-focus relative grid h-11 w-11 place-items-center rounded-full transition-colors duration-300 lg:hidden ${
        sheet ? "bg-[#f5e9cf] text-[#1c130c]" : "bg-[#c8102e] text-[#f5e9cf]"
      }`}
    >
      <span className="relative block h-3 w-5">
        <span
          className={`absolute left-0 block h-[2px] w-full rounded-full bg-current transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
            sheet ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0"
          }`}
        />
        <span
          className={`absolute left-0 block h-[2px] w-full rounded-full bg-current transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
            sheet ? "top-1/2 -translate-y-1/2 -rotate-45" : "bottom-0"
          }`}
        />
      </span>
    </button>
  );
}
