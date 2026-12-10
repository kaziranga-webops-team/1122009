'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserProfile, UserRole } from '@/types/portal';
import { normalizeDisplayName } from '@/lib/portal/utils/nameNormalization';
import { isMockMode, auth, googleProvider, db } from '@/lib/firebase';
import { clearPageCache } from '@/lib/portal/pageCache';
import { signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { INITIAL_SUPER_ADMIN_EMAILS } from '@/lib/portal/firebase/mockData';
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
  deniedEmail: string | null;
  loginError: string | null;
  clearLoginError: () => void;
  loading: boolean;
  isAccessDenied: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  switchDemoRole: (role: UserRole) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Staying signed in. Firebase keeps the session in this browser, so moving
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
  const [deniedEmail, setDeniedEmail] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAccessDenied, setIsAccessDenied] = useState<boolean>(false);
  const router = useRouter();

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

  const handleFirebaseUserLogin = async (fbUser: FirebaseUser): Promise<boolean> => {
    const email = (fbUser.email || '').trim().toLowerCase();

    // Block any non-IITM account immediately at sign-in: sign out, never record
    // an access request, and keep the person on /login with a clear message.
    if (!isIITMEmail(email)) {
      clearLastActive();
      setAccount(null);
      setIsAccessDenied(false);
      setDeniedEmail(null);
      setLoginError(
        email
          ? `${email} is not an IIT Madras study account. Use your IITM email (@ds, @es, @mg, @ae… .study.iitm.ac.in).`
          : 'Use your IIT Madras study email (@ds, @es, @mg, @ae… .study.iitm.ac.in).'
      );
      await firebaseSignOut(auth).catch(() => {});
      return false;
    }

    setLoginError(null);
    const isInitialSuperAdmin = INITIAL_SUPER_ADMIN_EMAILS.some((e) => e.toLowerCase() === email);

    // The access list and the profile are asked for together (one round trip,
    // not two). The profile read may be refused for someone not on the list;
    // that only matters once they are let in, and then it is read again below.
    const allowedDocRef = doc(db, 'allowedUsers', email);
    const userDocRef = doc(db, 'users', fbUser.uid);
    const [allowedSnap, earlyUserSnap] = await Promise.all([getDoc(allowedDocRef), getDoc(userDocRef).catch(() => null)]);

    if (!allowedSnap.exists() && !isInitialSuperAdmin) {
      // Tell the super admins straight away, so they can let the person in
      // without waiting to be asked. Once per browser session.
      {
        try {
          if (!sessionStorage.getItem(`kz-asked-${email}`)) {
            sessionStorage.setItem(`kz-asked-${email}`, '1');
            const token = await fbUser.getIdToken();
            void fetch('/api/auth/request-access', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ email, auto: true }),
            }).catch(() => {});
          }
        } catch {
          // storage or token unavailable: they can still ask from the page
        }
      }
      setIsAccessDenied(true);
      setDeniedEmail(email);
      setAccount(null);
      router.push('/access-denied');
      return false;
    }

    setIsAccessDenied(false);
    setDeniedEmail(null);

    // Ensure initial profile doc exists in Firestore if first login
    const userSnap = earlyUserSnap ?? (await getDoc(userDocRef));

    if (userSnap.exists()) {
      // Bookkeeping only: the portal does not wait for it.
      void updateDoc(userDocRef, { lastLoginAt: new Date().toISOString() }).catch(() => {});
    } else {
      const normalizedName = normalizeDisplayName(fbUser.displayName || 'Kaziranga Student');
      const defaultRole: UserRole = isInitialSuperAdmin ? 'SUPER_ADMIN' : 'USER';

      const newProfile: UserProfile = {
        uid: fbUser.uid,
        email: fbUser.email!,
        name: normalizedName,
        phone: '',
        region: '',
        level: '',
        programme: '',
        role: defaultRole,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        avatarUrl: fbUser.photoURL || undefined,
      };

      await setDoc(userDocRef, newProfile);
    }
    return true;
  };

  useEffect(() => {
    if (isMockMode) {
      const active = mockStore.getActiveUser();
      setAccount(active);
      setLoading(false);

      const unsubscribe = mockStore.subscribe(() => {
        const activeUser = mockStore.getActiveUser();
        if (activeUser) {
          const isSuperAdminEmail = INITIAL_SUPER_ADMIN_EMAILS.some(
            (e) => e.toLowerCase() === activeUser.email.toLowerCase()
          );
          if (!mockStore.isEmailAllowed(activeUser.email) && !isSuperAdminEmail) {
            console.warn('[AuthContext] User access revoked in latest allowed list:', activeUser.email);
            setAccount(null);
            setIsAccessDenied(true);
            setDeniedEmail(activeUser.email);
            router.push('/access-denied');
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
      let unsubscribeProfileDoc: Unsubscribe | null = null;

      // Real Firebase Auth Listener with real-time Firestore profile subscription
      const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
        setLoading(true);

        if (unsubscribeProfileDoc) {
          unsubscribeProfileDoc();
          unsubscribeProfileDoc = null;
        }

        if (fbUser) {
          // Unused for longer than the limit: close the old session quietly.
          const last = readLastActive();
          if (last && Date.now() - last > IDLE_LIMIT_MS) {
            clearLastActive();
            await firebaseSignOut(auth);
            return; // the listener runs again with no user
          }
          try {
            const isAllowed = await handleFirebaseUserLogin(fbUser);
            if (!isAllowed) {
              setLoading(false);
              return;
            }
            markActive();

            // Real-time Firestore Listener for logged-in user profile / role changes
            const userDocRef = doc(db, 'users', fbUser.uid);
            unsubscribeProfileDoc = onSnapshot(
              userDocRef,
              (snapshot) => {
                if (snapshot.exists()) {
                  const liveProfile = { uid: snapshot.id, ...snapshot.data() } as UserProfile;
                  console.log('[AuthContext] Real-time profile/role update received:', liveProfile.role);
                  setAccount(liveProfile);
                  handleDemotionCheck(liveProfile.role);
                }
                setLoading(false);
              },
              (err) => {
                console.error('[AuthContext] Profile snapshot listener error:', err);
                setLoading(false);
              }
            );
          } catch (err) {
            console.error('Login error:', err);
            setIsAccessDenied(true);
            setAccount(null);
            router.push('/access-denied');
            setLoading(false);
          }
        } else {
          setAccount(null);
          setLoading(false);
        }
      });

      return () => {
        if (unsubscribeProfileDoc) unsubscribeProfileDoc();
        unsubscribeAuth();
      };
    }
  }, []);

  const loginWithGoogle = async () => {
    setLoading(true);
    setIsAccessDenied(false);
    setLoginError(null);

    if (isMockMode) {
      const currentMock = mockStore.getActiveUser() || mockStore.getUsers()[0];
      mockStore.setActiveUser(currentMock);
      setAccount(currentMock);
      setLoading(false);
      router.push('/dashboard');
      return;
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        const isAllowed = await handleFirebaseUserLogin(result.user);
        if (isAllowed) {
          router.push('/dashboard');
        }
      }
    } catch (error: any) {
      console.error('Google Sign In Error:', error);
      if (error?.code !== 'auth/popup-closed-by-user') {
        toast.error('Sign-in failed', error.message || 'An unexpected error occurred.');
      }
    } finally {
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
    await firebaseSignOut(auth);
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

    if (isMockMode) {
      const updated = mockStore.updateUserProfile(account.uid, data);
      setAccount(updated);
      return;
    }

    const docRef = doc(db, 'users', account.uid);
    const updates = {
      ...data,
      updatedAt: new Date().toISOString(),
    };
    delete (updates as any).role;
    delete (updates as any).email;

    await updateDoc(docRef, updates);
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

    const fbUser = auth?.currentUser;
    if (!fbUser) {
      setAccount(null);
      return;
    }

    const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
    if (userSnap.exists()) {
      setAccount({ uid: userSnap.id, ...userSnap.data() } as UserProfile);
    }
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
        const token = await auth?.currentUser?.getIdToken();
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
        deniedEmail,
        loginError,
        clearLoginError,
        loading,
        isAccessDenied,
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
