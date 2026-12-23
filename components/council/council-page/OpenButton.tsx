"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Person } from "@/components/council/council-page/types";

/** Opens a person's profile drawer; provided by the page. */
export const OpenProfile = createContext<(p: Person) => void>(() => {});

/**
 * The whole card opens the person's profile from the bottom (contact details
 * included). The name is the real button; its overlay covers the card.
 */
export default function OpenButton({ p, className = "", children }: { p: Person; className?: string; /** The name, set some other way. */ children?: ReactNode }) {
  const open = useContext(OpenProfile);
  return (
    <button type="button" onClick={() => open(p)} className={`kz-focus text-left after:absolute after:inset-0 after:z-[1] ${className}`}>
      {children ?? p.name}
    </button>
  );
}
