"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";

import { ToastProvider } from "@/components/portal/ui/Toast";
import { AuthProvider } from "@/context/AuthContext";
import { portalFontVars } from "@/lib/portal/fonts";
import NavProgress from "@/components/shared/NavProgress";
import { isPortalPath } from "@/lib/core/portalPath";
import { isPageHidden, useHiddenSections } from "@/lib/content/siteSections";

// Only the pages that use these download them. While the portal's shell arrives
// (it is usually here already: the sign-in page fetches it early) its own
// background shows, not a white flash.
const PortalProviders = dynamic(() => import("@/components/portal/layout/PortalProviders").then((m) => m.PortalProviders), {
  loading: () => <div className="min-h-screen bg-surface" />,
});
const PageOff = dynamic(() => import("@/components/kz/PageOff"));

export default function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isPortalRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/super-admin") ||
    pathname === "/login" ||
    pathname.startsWith("/team-invitation") ||
    // House forms: native scrolling, so keys and the question flow behave.
    pathname.startsWith("/f/");

  // A page switched off in the portal (Website → Sections) shows a short note instead.
  const hidden = useHiddenSections();
  const pageOff = isPageHidden(hidden, pathname);

  const inPortalShell = isPortalPath(pathname);


  return (
    <ToastProvider>
      <AuthProvider>
        {/* Smooth scrolling is for the public site. Inside the portal it hijacked
            the wheel, so the sidebar and other inner lists would not scroll:
            anything under .ed-app scrolls natively, and nested scrollers
            elsewhere (modals, panels) keep their own scroll. */}
        {/* The public website only: the portal stays quiet. */}
        <SmoothScroll enabled={!isPortalRoute && !inPortalShell}>
          <NavProgress />
          {/* Every page brings its own header (KzHeader on the public site, the
              portal's top bar inside it, and the 404's own), so there is no global one. */}

          {pageOff ? (
            <PageOff />
          ) : inPortalShell ? (
            <div className={`${portalFontVars} contents`}>
              <PortalProviders>{children}</PortalProviders>
            </div>
          ) : (
            children
          )}
        </SmoothScroll>
      </AuthProvider>
    </ToastProvider>
  );
}

/**
 * Smooth scrolling for the public site only. In the portal it fought the
 * scroll lock of pop-ups: the page jumped up when one opened and dropped back
 * when it closed. The portal scrolls natively.
 */
function SmoothScroll({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  if (!enabled) return <>{children}</>;
  return (
    <ReactLenis
      root
      options={{
        // Smooth but responsive: the page follows the wheel closely.
        lerp: 0.1,
        smoothWheel: true,
        allowNestedScroll: true,
        prevent: (node) => node.classList?.contains("ed-app") ?? false,
      }}
    >
      {children}
    </ReactLenis>
  );
}
