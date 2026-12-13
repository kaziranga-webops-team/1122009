'use client';

import { useState, useMemo } from 'react';
import type { Registration, EventItem, MainEvent } from '@/types/portal';

/** Search text and filter choices for the registrations table, plus the rows they leave. */
export function useRegistrationFilters(
  registrations: Registration[],
  events: EventItem[],
  mainEvents: MainEvent[],
  initialEventId?: string | null
) {
  const initialEvent = initialEventId ? events.find((e) => e.id === initialEventId) : undefined;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMainEventId, setSelectedMainEventId] = useState(initialEvent?.mainEventId || 'ALL');
  const [selectedEventId, setSelectedEventId] = useState(initialEvent?.id || 'ALL');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [selectedProgramme, setSelectedProgramme] = useState('ALL');

  // Filtered registrations
  const filteredData = useMemo(() => {
    return registrations.filter((reg) => {
      const matchSearch =
        searchQuery === '' ||
        reg.nameSnapshot.toLowerCase().includes(searchQuery.toLowerCase()) ||
        reg.emailSnapshot.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (reg.phoneSnapshot && reg.phoneSnapshot.includes(searchQuery)) ||
        (reg.eventTitle && reg.eventTitle.toLowerCase().includes(searchQuery.toLowerCase()));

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
    selectedProgramme !== 'ALL' ||
    searchQuery !== '';

  const resetFilters = () => {
    setSelectedMainEventId('ALL');
    setSelectedEventId('ALL');
    setSelectedRegion('ALL');
    setSelectedLevel('ALL');
    setSelectedProgramme('ALL');
    setSearchQuery('');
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
    setSearchQuery,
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
