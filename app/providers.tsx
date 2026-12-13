"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { ToastProvider } from "@/components/portal/ui/Toast";
import { AuthProvider } from "@/context/AuthContext";
import { PortalProviders } from "@/components/portal/layout/PortalProviders";
import { portalFontVars } from "@/lib/portal/fonts";
import PageOff from "@/components/kz/PageOff";
import NavProgress from "@/components/NavProgress";
import { isPageHidden, useHiddenSections } from "@/lib/siteSections";

/** The portal's sections. They share one shell, mounted once while you move between them. */
const PORTAL_SHELL = ["/dashboard", "/admin", "/super-admin"];

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const pathname = usePathname();

  const isPortalRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/super-admin") ||
    pathname === "/login" ||
    pathname.startsWith("/team-invitation") ||
    pathname === "/my-registrations" ||
    pathname === "/notifications" ||
    pathname === "/profile" ||
    // House forms: native scrolling, so keys and the question flow behave.
    pathname.startsWith("/f/");

  // A page switched off in the portal (Website → Sections) shows a short note instead.
  const hidden = useHiddenSections();
  const pageOff = isPageHidden(hidden, pathname);

  const inPortalShell = PORTAL_SHELL.some((p) => pathname === p || pathname.startsWith(p + "/"));


  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ToastProvider>
          <AuthProvider>
            {/* Smooth scrolling is for the public site. Inside the portal it hijacked
                the wheel, so the sidebar and other inner lists would not scroll:
                anything under .ed-app scrolls natively, and nested scrollers
                elsewhere (modals, panels) keep their own scroll. */}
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
              <Toaster />
            </SmoothScroll>
          </AuthProvider>
        </ToastProvider>
      </TooltipProvider>
    </QueryClientProvider>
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
