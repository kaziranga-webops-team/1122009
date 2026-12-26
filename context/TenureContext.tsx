'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Tenure } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { listTenures, saveTenure, setActiveTenure } from '@/lib/portal/db/people';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { DEFAULT_TENURE_ID } from '@/lib/portal/tenure';
import { hasStoredSession } from '@/lib/auth/storedSession';
import { useAuth } from './AuthContext';

interface TenureContextType {
  tenures: Tenure[];
  activeTenure: Tenure | null;
  activeTenureId: string;
  loading: boolean;
  createTenure: (data: { id: string; displayName?: string; active?: boolean }) => Promise<void>;
  activateTenure: (tenureId: string) => Promise<void>;
  refreshTenures: () => Promise<void>;
}

const TenureContext = createContext<TenureContextType | undefined>(undefined);

export const TenureProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [tenures, setTenures] = useState<Tenure[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTenures = useCallback(async () => {
    try {
      if (isMockMode) {
        const list = mockStore.getTenures();
        setTenures(list);
      } else {
        const list = await listTenures();
        if (list.length) {
          setTenures(list);
        } else {
          // Fallback to default
          setTenures([
            {
              id: DEFAULT_TENURE_ID,
              name: DEFAULT_TENURE_ID,
              displayName: `${DEFAULT_TENURE_ID} Academic Tenure`,
              active: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ]);
        }
      }
    } catch (err) {
      console.warn('[TenureContext] Failed to load tenures, using defaults:', err);
      setTenures([
        {
          id: DEFAULT_TENURE_ID,
          name: DEFAULT_TENURE_ID,
          displayName: `${DEFAULT_TENURE_ID} Academic Tenure`,
          active: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Members only: asked for before sign-in, the database refuses. With a
  // session already here it goes out at once, beside the profile.
  const asked = useRef(false);
  const signedIn = Boolean(user);
  useEffect(() => {
    if (asked.current || !(isMockMode || signedIn || hasStoredSession())) return;
    asked.current = true;
    void fetchTenures();
  }, [signedIn, fetchTenures]);

  const activeTenure = tenures.find((t) => t.active) || tenures[0] || null;
  const activeTenureId = activeTenure ? activeTenure.id : DEFAULT_TENURE_ID;

  const createTenure = async ({
    id,
    displayName,
    active = false,
  }: {
    id: string;
    displayName?: string;
    active?: boolean;
  }) => {
    const cleanId = id.trim();
    const cleanName = displayName?.trim() || `${cleanId} Academic Tenure`;

    if (isMockMode) {
      if (user) {
        mockStore.createTenure(
          {
            id: cleanId,
            displayName: cleanName,
            active,
          },
          user
        );
      }
      await fetchTenures();
      return;
    }

    await saveTenure({ id: cleanId, name: cleanId, displayName: cleanName, active });

    await fetchTenures();
  };

  const activateTenure = async (tenureId: string) => {
    if (isMockMode) {
      if (user) {
        mockStore.setActiveTenure(tenureId, user);
      }
      await fetchTenures();
      return;
    }

    await setActiveTenure(tenureId);
    await fetchTenures();
  };

  return (
    <TenureContext.Provider
      value={{
        tenures,
        activeTenure,
        activeTenureId,
        loading,
        createTenure,
        activateTenure,
        refreshTenures: fetchTenures,
      }}
    >
      {children}
    </TenureContext.Provider>
  );
};

export const useTenure = () => {
  const context = useContext(TenureContext);
  if (!context) {
    throw new Error('useTenure must be used within a TenureProvider');
  }
  return context;
};
