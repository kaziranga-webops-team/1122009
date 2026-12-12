'use client';

import { useEffect } from 'react';
import { getDocs, query, where } from 'firebase/firestore';
import { EventItem } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { getEventsCollectionRef, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
import type { EventFormState } from './useEventFormState';

// Checks, as the organiser types, that the title, slug and display position
// are not already used by another event in the same parent event.
export function useUniquenessChecks(form: EventFormState, initialData?: Partial<EventItem>) {
  const {
    name,
    slug,
    displayOrder,
    mainEventId,
    setNameError,
    setIsCheckingName,
    setSlugError,
    setIsCheckingSlug,
    setOrderError,
    setIsCheckingOrder,
  } = form;

  // Real-time Event Title Uniqueness Validator
  useEffect(() => {
    if (!name.trim()) {
      setNameError(null);
      setIsCheckingName(false);
      return;
    }

    let isMounted = true;
    const checkNameUniqueness = async () => {
      setIsCheckingName(true);
      const cleanName = name.trim().toLowerCase();
      const currentGroupId = mainEventId || 'communityDayAug26';

      let isDuplicate = false;
      if (isMockMode) {
        const allEvents = mockStore.getEvents();
        isDuplicate = allEvents.some(
          (e) => e.name?.trim().toLowerCase() === cleanName && e.id !== initialData?.id,
        );
      } else {
        try {
          const nameQ = query(
            getEventsCollectionRef(DEFAULT_TENURE_ID, currentGroupId),
            where('name', '==', name.trim()),
          );
          const snap = await getDocs(nameQ);
          const dupes = snap.docs.filter((d) => d.id !== initialData?.id);
          isDuplicate = dupes.length > 0;
        } catch (err) {
          console.error('Event title uniqueness check error:', err);
        }
      }

      if (isMounted) {
        if (isDuplicate) {
          setNameError(
            `An event titled"${name.trim()}" already exists. Please choose a unique title.`,
          );
        } else {
          setNameError(null);
        }
        setIsCheckingName(false);
      }
    };

    const timer = setTimeout(checkNameUniqueness, 300);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [name, mainEventId, initialData?.id]);

  // Real-time Slug Uniqueness Validator
  useEffect(() => {
    if (!slug.trim()) {
      setSlugError(null);
      setIsCheckingSlug(false);
      return;
    }

    let isMounted = true;
    const checkSlugUniqueness = async () => {
      setIsCheckingSlug(true);
      const cleanSlug = slug.toLowerCase().trim();
      const currentGroupId = mainEventId || 'communityDayAug26';

      let isDuplicate = false;
      if (isMockMode) {
        const allEvents = mockStore.getEvents();
        isDuplicate = allEvents.some(
          (e) =>
            (e.slug?.toLowerCase() === cleanSlug || e.id?.toLowerCase() === cleanSlug) &&
            e.id !== initialData?.id,
        );
      } else {
        try {
          const slugQ = query(
            getEventsCollectionRef(DEFAULT_TENURE_ID, currentGroupId),
            where('slug', '==', cleanSlug),
          );
          const snap = await getDocs(slugQ);
          const dupes = snap.docs.filter((d) => d.id !== initialData?.id);
          isDuplicate = dupes.length > 0;
        } catch (err) {
          console.error('Slug uniqueness check error:', err);
        }
      }

      if (isMounted) {
        if (isDuplicate) {
          setSlugError(
            `"/${cleanSlug}" is already in use by another activity. Please choose a unique URL slug.`,
          );
        } else {
          setSlugError(null);
        }
        setIsCheckingSlug(false);
      }
    };

    const timer = setTimeout(checkSlugUniqueness, 300);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [slug, mainEventId, initialData?.id]);

  // Real-time Display Order Uniqueness Validator
  useEffect(() => {
    const parsed = parseInt(displayOrder, 10);
    if (isNaN(parsed) || parsed < 1) {
      setOrderError('Display order must be a positive number (1, 2, 3...)');
      setIsCheckingOrder(false);
      return;
    }

    let isMounted = true;
    const checkOrderUniqueness = async () => {
      setIsCheckingOrder(true);
      const currentGroupId = mainEventId || 'communityDayAug26';

      let duplicateEventName: string | null = null;
      if (isMockMode) {
        const allEvents = mockStore.getEvents();
        const conflict = allEvents.find(
          (e) =>
            (e.mainEventId === currentGroupId ||
              (!e.mainEventId && currentGroupId === 'communityDayAug26')) &&
            Number(e.displayOrder) === parsed &&
            e.id !== initialData?.id,
        );
        if (conflict) {
          duplicateEventName = conflict.name;
        }
      } else {
        try {
          const orderQ = query(
            getEventsCollectionRef(DEFAULT_TENURE_ID, currentGroupId),
            where('displayOrder', '==', parsed),
          );
          const snap = await getDocs(orderQ);
          const dupes = snap.docs.filter((d) => d.id !== initialData?.id);
          if (dupes.length > 0) {
            duplicateEventName = (dupes[0].data() as any)?.name || `Event #${dupes[0].id}`;
          }
        } catch (err) {
          console.error('Display order uniqueness check error:', err);
        }
      }

      if (isMounted) {
        if (duplicateEventName) {
          setOrderError(
            `Position #${parsed} is already taken by"${duplicateEventName}". Please choose an unused position.`,
          );
        } else {
          setOrderError(null);
        }
        setIsCheckingOrder(false);
      }
    };

    const timer = setTimeout(checkOrderUniqueness, 300);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [displayOrder, mainEventId, initialData?.id]);
}
