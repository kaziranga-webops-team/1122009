'use client';

import { useState } from 'react';
import { EventItem } from '@/types/portal';

// Guests and judges shown on the event page, with drag-to-reorder.
export function useGuestsState(initialData?: Partial<EventItem>) {
  const [hasGuests, setHasGuests] = useState(
    initialData?.hasGuests ||
      (Array.isArray(initialData?.guests) && initialData.guests.length > 0) ||
      false,
  );
  const [guests, setGuests] = useState<any[]>(() => {
    if (Array.isArray(initialData?.guests) && initialData.guests.length > 0) {
      return initialData.guests;
    }
    return [];
  });
  const [draggedGuestId, setDraggedGuestId] = useState<string | null>(null);
  const [dragOverGuestId, setDragOverGuestId] = useState<string | null>(null);

  const handleToggleHasGuests = (checked: boolean) => {
    setHasGuests(checked);
    if (checked && guests.length === 0) {
      setGuests([
        {
          id: Math.random().toString(36).slice(2, 9),
          name: '',
          designation: '',
          about: '',
          socialLinks: '',
          photoUrl: '',
        },
      ]);
    }
  };

  const handleAddGuest = () => {
    setGuests([
      ...guests,
      {
        id: Math.random().toString(36).slice(2, 9),
        name: '',
        designation: '',
        about: '',
        socialLinks: '',
        photoUrl: '',
      },
    ]);
  };

  const handleRemoveGuest = (id: string) => {
    const updated = guests.filter((g) => g.id !== id);
    setGuests(updated);
    if (updated.length === 0) {
      setHasGuests(false);
    }
  };

  const updateGuest = (id: string, field: string, value: any) => {
    setGuests(guests.map((g) => (g.id === id ? { ...g, [field]: value } : g)));
  };

  const handleReorderGuest = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setGuests((prev) => {
      const sourceIndex = prev.findIndex((g) => g.id === sourceId);
      const targetIndex = prev.findIndex((g) => g.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1) return prev;
      const updated = [...prev];
      const [moved] = updated.splice(sourceIndex, 1);
      updated.splice(targetIndex, 0, moved);
      return updated;
    });
  };

  return {
    hasGuests,
    setHasGuests,
    guests,
    setGuests,
    draggedGuestId,
    setDraggedGuestId,
    dragOverGuestId,
    setDragOverGuestId,
    handleToggleHasGuests,
    handleAddGuest,
    handleRemoveGuest,
    updateGuest,
    handleReorderGuest,
  };
}

export type GuestsState = ReturnType<typeof useGuestsState>;
