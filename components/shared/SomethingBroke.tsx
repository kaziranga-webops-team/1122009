"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RotateCw } from "lucide-react";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import { reloadForNewVersion } from "@/lib/core/newVersion";

/** What shows in place of a page that failed, with a way to try again. The portal keeps its own bar and menu around it. */
export default function SomethingBroke({ error, retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();
  const inPortal = /^\/(dashboard|admin|super-admin)(\/|$)/.test(pathname);

  useEffect(() => {
    if (!reloadForNewVersion(error)) console.error(error);
  }, [error]);

  if (inPortal) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16">
        <h1 className="font-display text-[1.6rem] font-bold leading-tight text-ink">This page did not open</h1>
        <p className="mt-2 text-ink-muted">Something went wrong on our side. Anything you had already saved is safe.</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="button" onClick={retry} className="inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-5 font-semibold text-surface">
            <RotateCw size={16} aria-hidden /> Try again
          </button>
          <Link href="/dashboard" className="py-2 font-semibold text-ink underline underline-offset-4">
            Go to your portal home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="kz-font kz-paper flex min-h-screen flex-col bg-[#f5e9cf] text-[#1c130c]">
      <KzHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-start justify-center px-5 pb-20 pt-[calc(var(--kz-header-h)+3rem)]">
        <h1 className="kz-serif text-[clamp(2rem,5vw,3rem)] leading-tight">This page did not open</h1>
        <p className="kz-lead mt-3 text-[#5e4a35]">Something went wrong on our side. It usually works on the next try.</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="button" onClick={retry} className="kz-btn kz-btn--forest kz-focus">
            Try again <RotateCw size={16} aria-hidden />
          </button>
          <Link href="/" className="kz-focus py-2 font-semibold underline underline-offset-4">
            Go to the home page
          </Link>
        </div>
      </main>
      <KzFooter />
    </div>
  );
}
