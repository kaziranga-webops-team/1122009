'use client';

import { useState, useMemo } from 'react';
import type { Registration, EventItem, MainEvent } from '@/types/portal';

/**
 * Filter choices for the registrations, plus the rows they leave. The search
 * text comes from the top bar (the page claims it), so it is passed in.
 */
export function useRegistrationFilters(
  registrations: Registration[],
  events: EventItem[],
  mainEvents: MainEvent[],
  initialEventId?: string | null,
  searchQuery = ''
) {
  const initialEvent = initialEventId ? events.find((e) => e.id === initialEventId) : undefined;
  const [selectedMainEventId, setSelectedMainEventId] = useState(initialEvent?.mainEventId || 'ALL');
  const [selectedEventId, setSelectedEventId] = useState(initialEvent?.id || 'ALL');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [selectedProgramme, setSelectedProgramme] = useState('ALL');

  // Filtered registrations
  const filteredData = useMemo(() => {
    return registrations.filter((reg) => {
      // Name, email, phone, event, team, and the answers they gave.
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        reg.nameSnapshot.toLowerCase().includes(q) ||
        reg.emailSnapshot.toLowerCase().includes(q) ||
        (reg.phoneSnapshot && reg.phoneSnapshot.includes(q)) ||
        (reg.eventTitle && reg.eventTitle.toLowerCase().includes(q)) ||
        (reg.teamName && reg.teamName.toLowerCase().includes(q)) ||
        Object.values(reg.customAnswers ?? {}).some((v) => String(v).toLowerCase().includes(q));

      const matchMainEvent =
        selectedMainEventId === 'ALL' || reg.mainEventId === selectedMainEventId;
      const matchEvent = selectedEventId === 'ALL' || reg.eventId === selectedEventId;
      const matchRegion = selectedRegion === 'ALL' || reg.regionSnapshot === selectedRegion;
      const matchLevel = selectedLevel === 'ALL' || reg.levelSnapshot === selectedLevel;
      const matchProgramme =
        selectedProgramme === 'ALL' || reg.programmeSnapshot === selectedProgramme;

      return (
        matchSearch && matchMainEvent && matchEvent && matchRegion && matchLevel && matchProgramme
      );
    });
  }, [
    registrations,
    searchQuery,
    selectedMainEventId,
    selectedEventId,
    selectedRegion,
    selectedLevel,
    selectedProgramme,
  ]);

  const hasActiveFilters =
    selectedMainEventId !== 'ALL' ||
    selectedEventId !== 'ALL' ||
    selectedRegion !== 'ALL' ||
    selectedLevel !== 'ALL' ||
    selectedProgramme !== 'ALL';

  const resetFilters = () => {
    setSelectedMainEventId('ALL');
    setSelectedEventId('ALL');
    setSelectedRegion('ALL');
    setSelectedLevel('ALL');
    setSelectedProgramme('ALL');
  };

  const festivalOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All festivals' },
      ...mainEvents.map((m) => ({ value: m.id, label: m.name })),
    ],
    [mainEvents]
  );

  const eventOptions = useMemo(() => {
    const evts = events.filter(
      (e) => selectedMainEventId === 'ALL' || e.mainEventId === selectedMainEventId
    );
    return [
      { value: 'ALL', label: 'All events' },
      ...evts.map((e) => ({ value: e.id, label: e.name })),
    ];
  }, [events, selectedMainEventId]);

  const regionOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All regions' },
      ...[
        'Bengaluru',
        'Chandigarh',
        'Chennai',
        'Delhi',
        'Hyderabad',
        'Kolkata',
        'Lucknow',
        'Mumbai',
        'Patna',
      ].map((r) => ({ value: r, label: r })),
    ],
    []
  );

  const levelOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All levels' },
      ...['Foundation', 'Diploma', 'Degree'].map((l) => ({ value: l, label: l })),
    ],
    []
  );

  const programmeOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All programmes' },
      ...[
        'Data Science & Applications',
        'Diploma in Programming',
        'Diploma in Data Science',
        'Electronic Systems',
        'Management and Data Science',
        'Aeronautics and Space Technology',
      ].map((p) => ({ value: p, label: p })),
    ],
    []
  );

  return {
    searchQuery,
    selectedMainEventId,
    setSelectedMainEventId,
    selectedEventId,
    setSelectedEventId,
    selectedRegion,
    setSelectedRegion,
    selectedLevel,
    setSelectedLevel,
    selectedProgramme,
    setSelectedProgramme,
    filteredData,
    hasActiveFilters,
    resetFilters,
    festivalOptions,
    eventOptions,
    regionOptions,
    levelOptions,
    programmeOptions,
  };
}

export type RegistrationFilters = ReturnType<typeof useRegistrationFilters>;
