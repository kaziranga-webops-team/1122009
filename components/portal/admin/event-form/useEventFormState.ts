'use client';

import { useState, useMemo } from 'react';
import { EventItem, EventOrganiser, EventRound, EventStatus, RegistrationType, MainEvent } from '@/types/portal';
import { useAuth } from '@/context/AuthContext';
import { COMMUNITIES } from '@/lib/communities/communities';

// Core field state for the event form. Submissions, guests and custom
// questions keep their own state in their own hooks.
export function useEventFormState(initialData?: Partial<EventItem>) {
  const { user } = useAuth();
  const isHead = user?.role === 'COMMUNITY_HEAD';
  const canCreateParentEvent = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  // A head organises for the communities they lead; everyone above may tag
  // any community or leave an event house-wide.
  const communityOptions = isHead
    ? COMMUNITIES.filter((c) => (user?.communitySlugs ?? []).includes(c.slug))
    : COMMUNITIES;
  const [communitySlug, setCommunitySlug] = useState<string>(
    initialData?.communitySlug ?? (isHead ? communityOptions[0]?.slug ?? '' : ''),
  );
  const [organisers, setOrganisers] = useState<EventOrganiser[]>(initialData?.organisers ?? []);
  const [rounds, setRounds] = useState<EventRound[]>(initialData?.rounds ?? []);
  const [eventGroups, setEventGroups] = useState<MainEvent[]>([]);
  const [mainEventId, setMainEventId] = useState(initialData?.mainEventId || '');
  const [showNewMegaEventInput, setShowNewMegaEventInput] = useState(false);
  const [newMegaEventName, setNewMegaEventName] = useState('');
  const [newMegaEventDescription, setNewMegaEventDescription] = useState('');
  const [newMegaEventCoverImage, setNewMegaEventCoverImage] = useState('');

  const [name, setName] = useState(initialData?.name || '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [isCheckingName, setIsCheckingName] = useState(false);
  const [slug, setSlug] = useState(initialData?.slug || '');
  const [slugError, setSlugError] = useState<string | null>(null);
  const [isCheckingSlug, setIsCheckingSlug] = useState(false);
  const [description, setDescription] = useState(initialData?.description || '');
  const [category, setCategory] = useState<string[]>(() => {
    if (Array.isArray(initialData?.category)) return initialData.category;
    if (typeof initialData?.category === 'string') return [initialData.category];
    return [];
  });
  const [displayOrder, setDisplayOrder] = useState<string>(
    initialData?.displayOrder ? String(initialData.displayOrder) : '1',
  );
  const [orderError, setOrderError] = useState<string | null>(null);
  const [isCheckingOrder, setIsCheckingOrder] = useState(false);

  const [startDateTime, setStartDateTime] = useState(
    initialData?.startDateTime
      ? new Date(initialData.startDateTime).toISOString().slice(0, 16)
      : '',
  );
  const [endDateTime, setEndDateTime] = useState(
    initialData?.endDateTime ? new Date(initialData.endDateTime).toISOString().slice(0, 16) : '',
  );
  const [registrationDeadline, setRegistrationDeadline] = useState(
    initialData?.registrationDeadline
      ? new Date(initialData.registrationDeadline).toISOString().slice(0, 16)
      : '',
  );
  const [venue, setVenue] = useState(initialData?.venue || '');
  const [venueType, setVenueType] = useState<'LINK' | 'TEXT'>(initialData?.venueType || 'LINK');
  const [venueUrlError, setVenueUrlError] = useState(false);
  const [registrationType, setRegistrationType] = useState<RegistrationType>(
    initialData?.registrationType || 'INDIVIDUAL',
  );
  const [maximumParticipants, setMaximumParticipants] = useState<string>(
    initialData?.maximumParticipants ? String(initialData.maximumParticipants) : '',
  );
  const [minimumTeamSize, setMinimumTeamSize] = useState<string>(
    initialData?.minimumTeamSize ? String(initialData.minimumTeamSize) : '2',
  );
  const [maximumTeamSize, setMaximumTeamSize] = useState<string>(
    initialData?.maximumTeamSize ? String(initialData.maximumTeamSize) : '4',
  );
  const [rulebookUrl, setRulebookUrl] = useState(initialData?.rulebookUrl || '');
  const [coverImageUrl, setCoverImageUrl] = useState(initialData?.coverImageUrl || '');
  const [status, setStatus] = useState<EventStatus | ''>(initialData?.status || '');
  // Our own form unless the organiser gives a Google Form.
  const [useGoogleForm, setUseGoogleForm] = useState(Boolean(initialData?.googleForm));
  const [googleFormText, setGoogleFormText] = useState(initialData?.googleForm || '');
  const [showOnWebsite, setShowOnWebsite] = useState(initialData?.showOnWebsite !== false);

  const [error, setError] = useState<string | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [validatedPayload, setValidatedPayload] = useState<any>(null);

  const teamSizeError = useMemo(() => {
    if (registrationType !== 'TEAM') return null;
    if (!minimumTeamSize && !maximumTeamSize) return null;
    const minVal = parseInt(minimumTeamSize, 10);
    const maxVal = parseInt(maximumTeamSize, 10);
    if (minimumTeamSize && (isNaN(minVal) || minVal <= 0)) {
      return 'Min team size cannot be 0 or negative.';
    }
    if (maximumTeamSize && (isNaN(maxVal) || maxVal <= 0)) {
      return 'Max team size cannot be 0 or negative.';
    }
    if (minimumTeamSize && maximumTeamSize && !isNaN(minVal) && !isNaN(maxVal) && minVal > maxVal) {
      return 'Min team size cannot be greater than Max.';
    }
    return null;
  }, [registrationType, minimumTeamSize, maximumTeamSize]);

  return {
    isHead,
    canCreateParentEvent,
    communityOptions,
    communitySlug,
    setCommunitySlug,
    organisers,
    setOrganisers,
    rounds,
    setRounds,
    eventGroups,
    setEventGroups,
    mainEventId,
    setMainEventId,
    showNewMegaEventInput,
    setShowNewMegaEventInput,
    newMegaEventName,
    setNewMegaEventName,
    newMegaEventDescription,
    setNewMegaEventDescription,
    newMegaEventCoverImage,
    setNewMegaEventCoverImage,
    name,
    setName,
    nameError,
    setNameError,
    isCheckingName,
    setIsCheckingName,
    slug,
    setSlug,
    slugError,
    setSlugError,
    isCheckingSlug,
    setIsCheckingSlug,
    description,
    setDescription,
    category,
    setCategory,
    displayOrder,
    setDisplayOrder,
    orderError,
    setOrderError,
    isCheckingOrder,
    setIsCheckingOrder,
    startDateTime,
    setStartDateTime,
    endDateTime,
    setEndDateTime,
    registrationDeadline,
    setRegistrationDeadline,
    venue,
    setVenue,
    venueType,
    setVenueType,
    venueUrlError,
    setVenueUrlError,
    registrationType,
    setRegistrationType,
    maximumParticipants,
    setMaximumParticipants,
    minimumTeamSize,
    setMinimumTeamSize,
    maximumTeamSize,
    setMaximumTeamSize,
    rulebookUrl,
    setRulebookUrl,
    coverImageUrl,
    setCoverImageUrl,
    status,
    setStatus,
    useGoogleForm,
    setUseGoogleForm,
    googleFormText,
    setGoogleFormText,
    showOnWebsite,
    setShowOnWebsite,
    error,
    setError,
    showPreviewModal,
    setShowPreviewModal,
    validatedPayload,
    setValidatedPayload,
    teamSizeError,
  };
}

export type EventFormState = ReturnType<typeof useEventFormState>;
