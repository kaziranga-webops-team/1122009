'use client';

import { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { detectInAppBrowser, type InAppBrowser } from '@/lib/auth/inAppBrowser';
import { ProblemNote } from './ProblemNote';
import { OpenInBrowser } from './OpenInBrowser';
import { REGION_THEMES, regionImage } from '@/components/portal/home/RegionArt';
import { REGIONS, type Region } from '@/lib/portal/regions';

function GoogleMark() {
  return (
    <svg className="h-6 w-6 shrink-0" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );
}

/** The one action on the page: a plain Google button, which says what it is doing. */
function GoogleButton({ onClick, busy, label, plain }: { onClick: () => void; busy: boolean; label: string; plain?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="kz-focus flex h-14 w-full items-center justify-center gap-3 rounded-[10px] border border-[#1c130c]/45 bg-white px-4 text-[1.05rem] font-semibold text-[#1c130c] transition-colors hover:border-[#1c130c] hover:bg-[#f5e9cf]/50 disabled:cursor-wait"
    >
      {busy ? <Loader2 size={22} className="animate-spin text-[#0f5e48]" aria-hidden /> : plain ? null : <GoogleMark />}
      <span aria-live="polite">{label}</span>
    </button>
  );
}

/** The city posters; the Kaziranga one stays off the login page. */
const CITIES = REGIONS.filter((r) => r !== 'Other');

/** One city's poster. Some are drawn with a pale edge of their own; the zoom trims it. */
function Poster({ region, className }: { region: Region; className: string }) {
  return (
    <span className={`block aspect-[4/3] shrink-0 overflow-hidden rounded-[10px] ${className}`} style={{ background: REGION_THEMES[region].sky }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={regionImage(region, 640)} alt="" decoding="async" className="h-full w-full scale-[1.12] object-cover" style={{ objectPosition: REGION_THEMES[region].focus }} />
    </span>
  );
}

/** The house's cities drifting past, with its welcome painted over them: one row on a phone, two columns on a laptop. */
function CityWall() {
  return (
    <div aria-hidden="true" className="relative h-[27svh] overflow-hidden bg-[#1c130c] py-3 lg:row-span-2 lg:py-0 lg:h-[100svh] lg:sticky lg:top-0">
      <div className="kz-ticker flex h-full w-max lg:hidden" style={{ ['--ticker-s' as string]: '80s' }}>
        {[...CITIES, ...CITIES].map((r, i) => (
          <Poster key={`${r}-${i}`} region={r} className="mr-3 h-full" />
        ))}
      </div>
      <div className="hidden grid-cols-2 gap-4 px-4 lg:grid">
        {[CITIES.slice(0, 5), CITIES.slice(5)].map((col, c) => (
          <div key={c} className={c ? 'kz-drift-down' : 'kz-drift-up'}>
            {[...col, ...col].map((r, i) => (
              <Poster key={`${r}-${i}`} region={r} className="mb-4 w-full" />
            ))}
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(28,19,12,0.92),rgba(28,19,12,0.6)_28%,rgba(28,19,12,0)_58%)]" />
      <p className="kz-display kz-offset absolute bottom-[9%] left-5 text-[2.7rem] leading-[0.9] text-[#f6b51e] sm:left-10 lg:bottom-[7%] lg:left-[7%] lg:text-[clamp(4rem,7vw,6.5rem)]" style={{ ['--offset' as string]: '#c8102e' }}>
        Come <br className="hidden lg:block" />
        on in.
      </p>
    </div>
  );
}

function LoginContent() {
  const { loginWithGoogle, retryAccess, signInStep, loginError, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Only a path on this site: never another website (an open redirect).
  const asked = searchParams.get('redirect') || '';
  const redirectTarget = asked.startsWith('/') && !asked.startsWith('//') && !asked.startsWith('/\\') ? asked : '/dashboard';

  useEffect(() => {
    if (user) router.replace(redirectTarget);
  }, [user, redirectTarget, router]);

  // What comes next (Google, then the portal) loads while they read this page.
  useEffect(() => {
    void Promise.all([import('@/lib/supabase/browser'), import('@/components/portal/layout/PortalProviders')]).catch(() => {});
  }, []);

  // Read after mounting: the server does not know which app opened the page.
  const [inApp, setInApp] = useState<InAppBrowser | null>(null);
  useEffect(() => setInApp(detectInAppBrowser(navigator.userAgent, window.location.href)), []);

  // Signed in: the same cream page while the portal opens, never a white flash.
  if (user) return <div className="min-h-screen w-full bg-[#f5e9cf]" />;

  const retry = loginError?.kind === 'check-failed';
  const buttonLabel =
    signInStep === 'google'
      ? 'Opening Google…'
      : signInStep === 'checking'
        ? 'Checking the house list…'
        : retry
          ? 'Try again'
          : loginError?.kind === 'wrong-account' || loginError?.kind === 'not-member'
            ? 'Choose another account'
            : 'Continue with Google';

  return (
    <div className="kz-font grid min-h-[100svh] w-full grid-rows-[auto_auto_1fr] bg-[#f5e9cf] text-[#1c130c] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <header className="flex items-center justify-between gap-3 px-5 py-4 sm:px-10 lg:col-start-2 lg:row-start-1 lg:px-14 lg:py-6">
        <Link href="/" className="kz-focus flex items-center gap-3">
          <Image src="/logo.png" alt="" width={40} height={40} className="h-10 w-10 rounded-full" />
          <span className="kz-wordmark text-[1.15rem]">Kaziranga House</span>
        </Link>
        <Link href="/" aria-label="Back to the site" className="kz-focus inline-flex min-h-11 items-center gap-1.5 text-[0.98rem] font-medium text-[#5e4a35] hover:text-[#1c130c]">
          <ArrowLeft size={16} aria-hidden /> Back<span className="-ml-0.5 hidden sm:inline">to the site</span>
        </Link>
      </header>

      <CityWall />

      <main className="flex justify-center px-5 pb-12 pt-10 sm:px-10 lg:col-start-2 lg:row-start-2 lg:items-center lg:px-14 lg:pb-28 lg:pt-6">
        <div className="kz-enter w-full max-w-[25rem]">
          <h1 className="kz-display text-[clamp(2.9rem,5vw,4rem)] leading-[0.95] text-[#0f5e48]">Sign in</h1>
          <p className="kz-lead mt-4 text-[#3d2f20]">Use your IIT Madras study account, the one ending in study.iitm.ac.in.</p>

          {loginError && <ProblemNote problem={loginError} />}

          {inApp && !signInStep ? (
            <OpenInBrowser inApp={inApp} onContinue={() => setInApp(null)} />
          ) : (
            <div className="mt-7">
              <GoogleButton onClick={() => void (retry ? retryAccess() : loginWithGoogle())} busy={signInStep !== null} label={buttonLabel} plain={retry} />
            </div>
          )}

          <p className="mt-5 text-[0.9rem] leading-relaxed text-[#5e4a35]">
            Only Kaziranga House members can enter. By continuing, you agree to our{' '}
            <Link href="/terms" className="kz-focus whitespace-nowrap underline underline-offset-2 hover:text-[#1c130c]">
              Terms of use
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="kz-focus whitespace-nowrap underline underline-offset-2 hover:text-[#1c130c]">
              Privacy policy
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
}

export function Login() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-[#f5e9cf]" />}>
      <LoginContent />
    </Suspense>
  );
}
