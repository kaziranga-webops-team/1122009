'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { UserProfile, UserRole } from '@/types/portal';
import type { Session } from '@supabase/supabase-js';
import { isMockMode } from '@/lib/core/mode';
import { accessToken } from '@/lib/supabase/token';
import { clearPageCache } from '@/lib/portal/pageCache';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { canViewAs, effectiveScope } from '@/lib/portal/roles';
import { readViewAs, writeViewAs, type ViewAs } from '@/lib/portal/viewAs';
import { checkAccess, cleanGoogleReturn, NOT_FINISHED, readGoogleReturn, type SignInProblem, type SignInStep } from '@/lib/auth/signIn';
import { clearLastActive, isIdleTooLong, markActive } from '@/lib/auth/idleSession';
import { hasSignInAnswer, hasStoredSession, isSessionKey } from '@/lib/auth/storedSession';
import { canSignInDirectly, finishGoogleReturn, goToGoogle } from '@/lib/auth/googleDirect';

/** Supabase and the profile queries, fetched once somebody is (or is about to be) signed in. */
async function loadBackend() {
  const load = () => Promise.all([import('@/lib/supabase/browser'), import('@/lib/portal/db/people')]);
  // A dropped connection gets one more go before anyone is told.
  const [{ supabase }, people] = await load().catch(() => new Promise((r) => setTimeout(r, 1500)).then(load));
  return { auth: supabase().auth, ...people };
}

interface AuthContextType {
  /**
   * The signed-in person as the portal should treat them right now: their own
   * profile, with the role (and communities) they are viewing the portal as.
   */
  user: UserProfile | null;
  /** The role on their actual profile, whatever they are viewing as. */
  realRole: UserRole | null;
  /** The role they have switched to, or null when viewing as themselves. */
  viewAs: ViewAs | null;
  /** Switch the portal to a lower role (or back to your own). */
  setViewAs: (role: UserRole, community?: string | null) => Promise<void>;
  /** Why the last sign-in did not go through, or null. */
  loginError: SignInProblem | null;
  loading: boolean;
  /** What signing in is busy with, for the button's words. */
  signInStep: SignInStep;
  loginWithGoogle: () => Promise<void>;
  /** Runs the house-list check again for someone already signed in to Google. */
  retryAccess: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  switchDemoRole: (role: UserRole) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** The same profile, apart from the times the server stamps on every visit. */
function sameProfile(a: UserProfile, b: UserProfile) {
  const bare = (p: UserProfile) => JSON.stringify({ ...p, lastLoginAt: null, updatedAt: null });
  return bare(a) === bare(b);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [account, setAccount] = useState<UserProfile | null>(null);
  const [viewAs, setViewAsState] = useState<ViewAs | null>(null);
  const [loginError, setLoginError] = useState<SignInProblem | null>(null);
  const [signInStep, setSignInStep] = useState<SignInStep>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();
  const googleReturn = useRef<'code' | 'error' | null>(null);
  const openSession = useRef<((session: Session | null) => Promise<void>) | null>(null);
  const startBackend = useRef<(() => Promise<void>) | null>(null);

  // The reason stays for as long as the sign-in page is open, and goes when
  // they leave it. (Following the address, not the page's own unmounting,
  // which also happens while it is still settling and wiped the message.)
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === '/login' && pathname !== '/login') setLoginError(null);
    lastPath.current = pathname;
  }, [pathname]);

  const handleDemotionCheck = (newRole: UserRole) => {
    if (typeof window === 'undefined') return;
    const currentPath = window.location.pathname;

    if (currentPath.startsWith('/super-admin') && newRole !== 'SUPER_ADMIN') {
      console.warn('[AuthContext] Super Admin role demoted. Redirecting away from privileged route:', currentPath);
      router.replace('/dashboard');
    } else if (currentPath.startsWith('/admin') && newRole === 'USER') {
      console.warn('[AuthContext] Admin role demoted to User. Redirecting away from privileged route:', currentPath);
      router.replace('/dashboard');
    }
  };

  const signOutQuietly = () => loadBackend().then(({ auth }) => auth.signOut()).catch(() => {});

  useEffect(() => {
    if (isMockMode) {
      const active = mockStore.getActiveUser();
      setAccount(active);
      setLoading(false);

      const unsubscribe = mockStore.subscribe(() => {
        const activeUser = mockStore.getActiveUser();
        if (activeUser) {
          if (activeUser.isAccessRevoked) {
            setAccount(null);
            setLoginError({ kind: 'not-member', message: 'This account is not active in Kaziranga House right now.' });
            router.push('/login');
            return;
          }
          setAccount(activeUser);
          handleDemotionCheck(activeUser.role);
        } else {
          setAccount(null);
        }
      });
      return () => unsubscribe();
    } else {
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem('kazi_active_user');
        } catch {
          // ignore localStorage access errors
        }
      }
      // Read before Supabase starts, which tidies the address itself.
      const back = readGoogleReturn();
      if (back) googleReturn.current = back;
      if (back === 'code') setSignInStep('checking');

      let live = true;
      let stopWatching: (() => void) | null = null;
      let verifiedUid: string | null = null;
      let openingUid: string | null = null;

      /** Closes the session and says why on the sign-in page. */
      const turnAway = async (problem: SignInProblem) => {
        stopWatching?.();
        stopWatching = null;
        clearLastActive();
        setAccount(null);
        setLoginError(problem);
        await signOutQuietly();
      };

      const onSession = async (session: Session | null) => {
        if (!live) return;
        if (!session) {
          stopWatching?.();
          stopWatching = null;
          verifiedUid = null;
          setAccount(null);
          setLoading(false);
          setSignInStep(null);
          // Back from Google and nobody is signed in: they closed it, or the
          // link was opened in another browser. Never leave that unsaid.
          if (googleReturn.current) {
            setLoginError(NOT_FINISHED);
            cleanGoogleReturn();
          }
          googleReturn.current = null;
          return;
        }
        googleReturn.current = null;
        const uid = session.user.id;
        // Token refreshes don't need the house-list check again.
        if (verifiedUid === uid || openingUid === uid) return;

        // Unused for longer than the limit: close the old session quietly.
        if (isIdleTooLong()) {
          clearLastActive();
          await signOutQuietly();
          return; // the listener runs again with no session
        }

        openingUid = uid;
        setLoading(true);
        setSignInStep('checking');
        try {
          // Someone who has been here before goes straight in on their stored
          // profile while the house list (a slow sheet) is checked behind them.
          // The database decides what they may read either way.
          let settled = false;
          let known: UserProfile | null = null;
          const { getProfile, watchProfile } = await loadBackend();
          const knownProfile = getProfile(uid)
            .then((p) => {
              if (!live || settled || !p || p.isAccessRevoked) return;
              known = p;
              setLoginError(null);
              setAccount(p);
              setLoading(false);
              setSignInStep(null);
            })
            .catch(() => {});

          const result = await checkAccess(session);
          if (!live) return;

          if (!result.ok && result.problem.kind !== 'check-failed') {
            settled = true;
            await turnAway(result.problem);
            return;
          }
          if (!result.ok) {
            // Our trouble, not theirs: a member stays in, and a newcomer keeps
            // their Google session so "Try again" is one tap.
            await knownProfile;
            if (!known) {
              setLoginError(result.problem);
              return;
            }
          } else {
            settled = true;
            setLoginError(null);
            const fresh = result.profile;
            if (fresh) setAccount((prev) => (prev && sameProfile(prev, fresh) ? prev : fresh));
          }
          verifiedUid = uid;
          markActive();

          // Live updates to the member's own profile (role changes, revokes).
          stopWatching?.();
          stopWatching = watchProfile(uid, (liveProfile) => {
            if (liveProfile.isAccessRevoked) {
              void turnAway({ kind: 'not-member', message: 'Your email is no longer on the Kaziranga House list.' });
              return;
            }
            setAccount((prev) => (prev && sameProfile(prev, liveProfile) ? prev : liveProfile));
            handleDemotionCheck(liveProfile.role);
          });
        } finally {
          openingUid = null;
          if (live) {
            setLoading(false);
            setSignInStep(null);
          }
        }
      };
      openSession.current = onSession;

      let stopListening: (() => void) | null = null;
      let starting = false;
      /** Opens Supabase, which reports the session it finds and every change after. */
      const start = async () => {
        if (starting) return;
        starting = true;
        try {
          const { auth } = await loadBackend();
          // First, so the listener starts with whoever just came back.
          await finishGoogleReturn(auth);
          if (!live) return;
          // Supabase asks that the listener itself does no database work, so
          // each event is handled on the next tick.
          const { data } = auth.onAuthStateChange((_event, session) => {
            setTimeout(() => void onSession(session), 0);
          });
          stopListening = () => data.subscription.unsubscribe();
        } catch {
          starting = false;
          if (!live) return;
          setLoginError({ kind: 'check-failed', message: 'The page did not load fully. Check your connection and try again.' });
          setLoading(false);
          setSignInStep(null);
        }
      };

      startBackend.current = start;

      // Nobody signed in and nobody on the way back: a visitor, who needs none of it.
      if (hasStoredSession() || hasSignInAnswer()) void start();
      else setLoading(false);

      // Signing in on another tab signs this one in too.
      const onStorage = (e: StorageEvent) => {
        if (e.newValue && isSessionKey(e.key)) void start();
      };
      window.addEventListener('storage', onStorage);

      return () => {
        live = false;
        stopWatching?.();
        stopListening?.();
        window.removeEventListener('storage', onStorage);
      };
    }
  }, []);

  // Back from Google's page with the browser's Back button: some browsers show
  // this page exactly as it was left, so the button must be usable again.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setSignInStep((step) => (step === 'google' ? null : step));
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const loginWithGoogle = async () => {
    setLoginError(null);

    if (isMockMode) {
      const currentMock = mockStore.getActiveUser() || mockStore.getUsers()[0];
      mockStore.setActiveUser(currentMock);
      setAccount(currentMock);
      return;
    }

    setSignInStep('google');

    // Straight to Google and back to our own address, so its page names this
    // site; through Supabase below when that is not set up.
    if (canSignInDirectly()) {
      const left = await goToGoogle().then(() => true, () => false);
      if (left) return;
    }

    // Off to Google and back to this page (which keeps ?redirect=), where
    // the session is picked up and checked against the house sheet.
    const { error } = await loadBackend()
      .then(({ auth }) =>
        auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}`,
            // `hd: '*'` hides consumer @gmail.com accounts in Google's picker;
            // the server still checks the address and the house sheet.
            queryParams: { prompt: 'select_account', hd: '*' },
          },
        })
      )
      .catch((e: unknown) => ({ error: e }));
    if (error) {
      console.error('Google Sign In Error:', error);
      setLoginError({ kind: 'not-finished', message: 'Google did not open. Check your connection and try again.' });
      setSignInStep(null);
    }
  };

  const retryAccess = async () => {
    if (isMockMode) return loginWithGoogle();
    setLoginError(null);
    const session = await loadBackend()
      .then(({ auth }) => auth.getSession())
      .then(({ data }) => data.session)
      .catch(() => null);
    // The session ran out while they waited: start from Google after all.
    if (!session) return loginWithGoogle();
    // Listening from here on, if the connection had dropped before it could begin.
    await startBackend.current?.();
    await openSession.current?.(session);
  };

  const logout = async () => {
    clearPageCache();
    writeViewAs(null);
    setViewAsState(null);

    if (isMockMode) {
      mockStore.setActiveUser(null);
      setAccount(null);
      router.push('/login');
      return;
    }

    clearLastActive();
    await signOutQuietly();
    setAccount(null);
    router.push('/login');
  };

  // While signed in, any use of the site (on any page) counts as activity.
  // Written at most every five minutes.
  useEffect(() => {
    if (!account) return;
    let last = 0;
    const touch = () => {
      if (Date.now() - last < 5 * 60 * 1000) return;
      last = Date.now();
      markActive();
    };
    touch();
    const events = ['pointerdown', 'keydown', 'visibilitychange'] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, touch));
  }, [account]);

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!account) return;

    // Sheet-assigned and identity fields cannot be modified by the user.
    const updates: Record<string, any> = {
      ...data,
      updatedAt: new Date().toISOString(),
    };
    delete updates.role;
    delete updates.email;
    delete updates.uid;
    delete updates.createdAt;
    delete updates.term;
    delete updates.house;
    delete updates.region;
    delete updates.allocatedRegion;
    delete updates.isAccessRevoked;
    delete updates.revokedAt;
    delete updates.revokedBy;

    if (isMockMode) {
      const updated = mockStore.updateUserProfile(account.uid, updates);
      setAccount(updated);
      return;
    }

    await (await loadBackend()).updateOwnProfile(account.uid, updates);
    setAccount((prev) => (prev ? { ...prev, ...updates } : null));
  };

  const switchDemoRole = (role: UserRole) => {
    if (!isMockMode) return;
    writeViewAs(null);
    setViewAsState(null);
    const targetUser = mockStore.getUsers().find((u) => u.role === role) || mockStore.getUsers()[0];
    mockStore.setActiveUser(targetUser);
    setAccount(targetUser);
  };

  const refreshUser = async () => {
    if (isMockMode) {
      setAccount(mockStore.getActiveUser());
      return;
    }

    const { auth, getProfile } = await loadBackend();
    const { data } = await auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) {
      setAccount(null);
      return;
    }

    const profile = await getProfile(uid);
    if (profile) setAccount(profile);
  };

  // The chosen view survives a reload within this tab.
  useEffect(() => {
    setViewAsState(readViewAs());
  }, []);

  // A view the account may no longer take (after a demotion, say) is dropped.
  useEffect(() => {
    if (account && viewAs && !canViewAs(account.role, viewAs.role)) {
      writeViewAs(null);
      setViewAsState(null);
    }
  }, [account, viewAs]);

  const user = useMemo<UserProfile | null>(() => {
    if (!account) return null;
    const scope = effectiveScope(
      { role: account.role, communitySlugs: account.communitySlugs ?? [] },
      viewAs?.role,
      viewAs?.community
    );
    return { ...account, role: scope.role, communitySlugs: scope.communitySlugs };
  }, [account, viewAs]);

  const setViewAs = useCallback(
    async (role: UserRole, community?: string | null) => {
      if (!account || !canViewAs(account.role, role)) return;
      const next: ViewAs | null =
        role === account.role ? null : { role, community: role === 'COMMUNITY_HEAD' ? community ?? null : null };
      writeViewAs(next);
      setViewAsState(next);

      if (isMockMode) return;
      try {
        const token = await accessToken();
        if (!token) return;
        await fetch('/api/portal/view-as', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ role, community: next?.community ?? null }),
        });
      } catch {
        // The switch already applies; only the audit entry was missed.
      }
    },
    [account]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        realRole: account?.role ?? null,
        viewAs,
        setViewAs,
        loginError,
        loading,
        signInStep,
        loginWithGoogle,
        retryAccess,
        logout,
        updateProfile,
        switchDemoRole,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
