"use client";

import { ViewTransition, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isPortalPath } from "@/lib/core/portalPath";

/** Laptops only: taking the pictures of both pages makes a weak phone wait, so phones and tablets change page at once. */
const onLaptop = () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px) and (hover: hover)").matches;

/** The first page has opened. It is drawn on the server, which cannot know the device, so only the pages after it can differ. */
let arrived = false;

/**
 * Moving between pages of the website: the next page melts in over the last
 * one while the header stays where it is. The browser does the drawing (its
 * View Transitions, styled in app/styles/site/transitions.css), so no script
 * runs while it plays; a browser without them gets the plain fade-in. On
 * phones there is no transition at all.
 *
 * The portal is left out: its shell stays put and it has an entrance of its own
 * (`PageTransition` in components/portal/ui/Motion.tsx).
 */
export default function PageTransition({ children, part = false }: { children: ReactNode; /** Only the inside of a page changes, on a ground that stays (the Study zone). */ part?: boolean }) {
  const pathname = usePathname();
  // React starts a transition for any new page that holds a <ViewTransition>, even one set to "none", so on phones it is left out.
  const [plain] = useState(() => arrived && !onLaptop());
  useEffect(() => {
    arrived = true;
  }, []);
  const page = <div className={`page-enter w-full origin-top ${part ? "" : "min-h-screen"}`}>{children}</div>;
  if (plain || isPortalPath(pathname)) return page;
  const look = !onLaptop() ? "none" : part ? "kz-part" : "kz-page";
  return (
    <ViewTransition enter={look} exit={look} default="none">
      {page}
    </ViewTransition>
  );
}
