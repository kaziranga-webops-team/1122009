'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserProfile, UserRole } from '@/types/portal';
import type { Session } from '@supabase/supabase-js';
import { isMockMode } from '@/lib/core/mode';
import { accessToken, supabase } from '@/lib/supabase/browser';
import { getProfile, updateOwnProfile, watchProfile } from '@/lib/portal/db/people';
import { clearPageCache } from '@/lib/portal/pageCache';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { useToast } from '@/components/portal/ui/Toast';
import { canViewAs, effectiveScope } from '@/lib/portal/roles';
import { readViewAs, writeViewAs, type ViewAs } from '@/lib/portal/viewAs';
import { isIITMEmail } from '@/lib/portal/utils/emailValidation';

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
  loginError: string | null;
  clearLoginError: () => void;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  switchDemoRole: (role: UserRole) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Staying signed in. Supabase keeps the session in this browser, so moving
 * between the website and the portal never asks you to sign in again, and
 * closing the tab does not sign you out. A session left unused for a week
 * is closed the next time the site opens, so a shared or lost device does
 * not stay in someone's account for ever.
 */
const LAST_ACTIVE_KEY = 'kz-last-active';
const IDLE_LIMIT_MS = 7 * 24 * 60 * 60 * 1000;

function readLastActive(): number | null {
  try {
    const v = Number(localStorage.getItem(LAST_ACTIVE_KEY));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

function markActive() {
  try {
    localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
  } catch {
    // private windows may refuse storage; the session simply never times out
  }
}

function clearLastActive() {
  try {
    localStorage.removeItem(LAST_ACTIVE_KEY);
  } catch {
    // ignore
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Safe: <ToastProvider> wraps <AuthProvider> in the root layout.
  const toast = useToast();
  const [account, setAccount] = useState<UserProfile | null>(null);
  const [viewAs, setViewAsState] = useState<ViewAs | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();
  const inFlightVerifyRef = useRef<Map<string, Promise<boolean>>>(new Map());

  const clearLoginError = useCallback(() => setLoginError(null), []);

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

  const signOutQuietly = () => supabase().auth.signOut().catch(() => {});

  /** Checks a signed-in person against the house sheet; false if declined. */
  const verifyWithSheet = async (session: Session): Promise<boolean> => {
    const email = (session.user.email || '').trim().toLowerCase();

    // Block any non-IITM account immediately at sign-in.
    if (!isIITMEmail(email)) {
      clearLastActive();
      setAccount(null);
      setLoginError(
        email
          ? `${email} is not an IIT Madras study account. Use your IITM email (@ds, @es, @mg, @ae… .study.iitm.ac.in).`
          : 'Use your IIT Madras study email (@ds, @es, @mg, @ae… .study.iitm.ac.in).'
      );
      await signOutQuietly();
      return false;
    }

    const meta = session.user.user_metadata ?? {};
    const res = await fetch('/api/auth/verify-access', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        displayName: meta.full_name || meta.name || '',
        photoURL: meta.avatar_url || meta.picture || '',
      }),
    });

    const data = (await res.json().catch(() => null)) as {
      approved?: boolean;
      message?: string;
      profile?: UserProfile;
    } | null;

    if (!res.ok || !data?.approved) {
      clearLastActive();
      setAccount(null);
      setLoginError(data?.message || 'Access declined. Your email is not approved for Kaziranga House.');
      await signOutQuietly();
      return false;
    }

    setLoginError(null);
    if (data.profile) {
      setAccount(data.profile);
    }
    return true;
  };

  const handleSignedIn = (session: Session): Promise<boolean> => {
    const uid = session.user.id;
    const existing = inFlightVerifyRef.current.get(uid);
    if (existing) return existing;

    const promise = verifyWithSheet(session).finally(() => {
      inFlightVerifyRef.current.delete(uid);
    });
    inFlightVerifyRef.current.set(uid, promise);
    return promise;
  };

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
            setLoginError('Access declined. This account is not currently active for Kaziranga House.');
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
      let stopWatching: (() => void) | null = null;
      let verifiedUid: string | null = null;

      const onSession = async (session: Session | null) => {
        if (!session) {
          stopWatching?.();
          stopWatching = null;
          verifiedUid = null;
          setAccount(null);
          setLoading(false);
          return;
        }
        // Token refreshes don't need the sheet check again.
        if (verifiedUid === session.user.id) return;
        setLoading(true);

        // Unused for longer than the limit: close the old session quietly.
        const last = readLastActive();
        if (last && Date.now() - last > IDLE_LIMIT_MS) {
          clearLastActive();
          await signOutQuietly();
          return; // the listener runs again with no session
        }
        try {
          const isAllowed = await handleSignedIn(session);
          if (!isAllowed) {
            setLoading(false);
            return;
          }
          verifiedUid = session.user.id;
          markActive();

          // Live updates to the member's own profile (role changes, revokes).
          stopWatching?.();
          stopWatching = watchProfile(session.user.id, (liveProfile) => {
            if (liveProfile.isAccessRevoked) {
              clearLastActive();
              setAccount(null);
              setLoginError('Access declined. Your email is no longer active on the Kaziranga House sheet.');
              void signOutQuietly();
              return;
            }
            setAccount(liveProfile);
            handleDemotionCheck(liveProfile.role);
          });
          setLoading(false);
        } catch (err) {
          console.error('Login error:', err);
          clearLastActive();
          setAccount(null);
          setLoginError('Could not verify your access against the house sheet. Please try again.');
          await signOutQuietly();
          setLoading(false);
        }
      };

      // Supabase asks that the listener itself does no database work, so
      // each event is handled on the next tick.
      const { data: listener } = supabase().auth.onAuthStateChange((_event, session) => {
        setTimeout(() => void onSession(session), 0);
      });

      return () => {
        stopWatching?.();
        listener.subscription.unsubscribe();
      };
    }
  }, []);

  const loginWithGoogle = async () => {
    setLoading(true);
    setLoginError(null);

    if (isMockMode) {
      const currentMock = mockStore.getActiveUser() || mockStore.getUsers()[0];
      mockStore.setActiveUser(currentMock);
      setAccount(currentMock);
      setLoading(false);
      return;
    }

    // Off to Google and back to this page (which keeps ?redirect=), where
    // the session is picked up and checked against the house sheet.
    const { error } = await supabase().auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}`,
        // `hd: '*'` hides consumer @gmail.com accounts in Google's picker;
        // the server still checks the address and the house sheet.
        queryParams: { prompt: 'select_account', hd: '*' },
      },
    });
    if (error) {
      console.error('Google Sign In Error:', error);
      toast.error('Sign-in failed', error.message || 'An unexpected error occurred.');
      setLoading(false);
    }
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

    await updateOwnProfile(account.uid, updates);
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

    const { data } = await supabase().auth.getSession();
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
        clearLoginError,
        loading,
        loginWithGoogle,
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
