'use client';

import { FormJumpBar } from './FormJumpBar';
import { sanitizeHtml } from '@/lib/safeHtml';
import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { EventItem, EventStatus, RegistrationType, MainEvent } from '@/types/portal';
import { eventSchema } from '@/lib/portal/validation/schemas';
import { cn } from '@/lib/utils';
import { isValidUrl, normalizeUrl } from '@/lib/portal/utils/urlValidation';
import { Button } from '@/components/portal/ui/Button';
import { Card } from '@/components/portal/ui/Card';
import { UrlInput } from '@/components/portal/ui/UrlInput';
import { EventStatusBadge } from '@/components/portal/events/EventStatusBadge';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { AlertCircle, Calendar, Link as LinkIcon, MapPin, Users, Layers, Hash, SortAsc, Plus, Trash2, CheckCircle2, AlertTriangle, Eye, X, FileText, ExternalLink, Clock, UploadCloud, GripVertical, UserCheck } from 'lucide-react';
import { getDocs, setDoc, doc, query, where } from 'firebase/firestore';
import { isMockMode } from '@/lib/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import {
  getMainEventsCollectionRef,
  getEventsCollectionRef,
  DEFAULT_TENURE_ID,
} from '@/lib/portal/firebase/paths';
import { RichDescriptionEditor } from '@/components/portal/ui/RichDescriptionEditor';
import { useAuth } from '@/context/AuthContext';
import { COMMUNITIES } from '@/lib/communities';

interface EventFormProps {
  initialData?: Partial<EventItem>;
  onSubmit: (
    data: Omit<EventItem, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
  ) => Promise<void>;
  isLoading?: boolean;
}

export const EventForm: React.FC<EventFormProps> = ({
  initialData,
  onSubmit,
  isLoading = false,
}) => {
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
  const [customQuestions, setCustomQuestions] = useState<any[]>(initialData?.customQuestions || []);
  const [showOnWebsite, setShowOnWebsite] = useState(initialData?.showOnWebsite !== false);
  const [requireSubmission, setRequireSubmission] = useState(
    initialData?.requireSubmission || false,
  );
  const [submissionTiming, setSubmissionTiming] = useState<string[]>(() => {
    if (Array.isArray(initialData?.submissionTiming)) return initialData.submissionTiming;
    if (typeof initialData?.submissionTiming === 'string') return [initialData.submissionTiming];
    return [];
  });
  const [submissionRequirements, setSubmissionRequirements] = useState<any[]>(() => {
    if (initialData?.submissionRequirements && initialData.submissionRequirements.length > 0) {
      const timings = Array.isArray(initialData?.submissionTiming)
        ? initialData.submissionTiming
        : typeof initialData?.submissionTiming === 'string'
          ? [initialData.submissionTiming]
          : [];
      return initialData.submissionRequirements.map((r: any) => ({
        ...r,
        timing:
          r.timing ||
          (timings.includes('DURING_REGISTRATION') ? 'DURING_REGISTRATION' : 'AFTER_REGISTRATION'),
        required: r.required !== false,
      }));
    }
    return [];
  });
  const [duringSubmissionInstructions, setDuringSubmissionInstructions] = useState(
    initialData?.duringSubmissionInstructions ||
      (initialData?.submissionTiming?.includes('DURING_REGISTRATION')
        ? initialData?.submissionInstructions
        : '') ||
      '',
  );
  const [afterSubmissionInstructions, setAfterSubmissionInstructions] = useState(
    initialData?.afterSubmissionInstructions ||
      (initialData?.submissionTiming?.includes('AFTER_REGISTRATION')
        ? initialData?.submissionInstructions
        : '') ||
      '',
  );
  const [submissionDeadline, setSubmissionDeadline] = useState(
    initialData?.submissionDeadline
      ? new Date(initialData.submissionDeadline).toISOString().slice(0, 16)
      : '',
  );

  const router = useRouter();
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

  const handleAddQuestion = () => {
    setCustomQuestions([
      ...customQuestions,
      {
        id: Math.random().toString(36).slice(2, 9),
        question: '',
        type: 'text',
        required: true,
        options: [],
      },
    ]);
  };

  const handleRemoveQuestion = (id: string) => {
    setCustomQuestions(customQuestions.filter((q) => q.id !== id));
  };

  const updateQuestion = (id: string, field: string, value: any) => {
    setCustomQuestions(
      customQuestions.map((q) => {
        if (q.id === id) {
          const updated = { ...q, [field]: value };
          if (
            field === 'type' &&
            (value === 'radio' || value === 'checkbox') &&
            (!q.options || q.options.length === 0)
          ) {
            updated.options = ['', ''];
          }
          return updated;
        }
        return q;
      }),
    );
  };

  const handleAddOption = (questionId: string) => {
    setCustomQuestions(
      customQuestions.map((q) => {
        if (q.id === questionId) {
          return { ...q, options: [...(q.options || []), ''] };
        }
        return q;
      }),
    );
  };

  const handleUpdateOption = (questionId: string, optIndex: number, value: string) => {
    setCustomQuestions(
      customQuestions.map((q) => {
        if (q.id === questionId) {
          const newOptions = [...(q.options || [])];
          newOptions[optIndex] = value;
          return { ...q, options: newOptions };
        }
        return q;
      }),
    );
  };

  const handleRemoveOption = (questionId: string, optIndex: number) => {
    setCustomQuestions(
      customQuestions.map((q) => {
        if (q.id === questionId) {
          const newOptions = (q.options || []).filter((_: any, idx: number) => idx !== optIndex);
          return { ...q, options: newOptions };
        }
        return q;
      }),
    );
  };

  const [draggedOpt, setDraggedOpt] = useState<{ qId: string; index: number } | null>(null);
  const [dragOverOpt, setDragOverOpt] = useState<{ qId: string; index: number } | null>(null);

  const handleReorderOption = (questionId: string, sourceIndex: number, targetIndex: number) => {
    if (sourceIndex === targetIndex) return;
    setCustomQuestions(
      customQuestions.map((q) => {
        if (q.id === questionId) {
          const newOptions = [...(q.options || [])];
          const [moved] = newOptions.splice(sourceIndex, 1);
          newOptions.splice(targetIndex, 0, moved);
          return { ...q, options: newOptions };
        }
        return q;
      }),
    );
  };

  const handleAddSubmissionReq = (
    timing: 'DURING_REGISTRATION' | 'AFTER_REGISTRATION' = 'DURING_REGISTRATION',
  ) => {
    setSubmissionRequirements([
      ...submissionRequirements,
      {
        id: Math.random().toString(36).slice(2, 9),
        label: '',
        type: 'LINK',
        timing,
        deadline: null,
        required: true,
      },
    ]);
  };
  const handleRemoveSubmissionReq = (id: string) => {
    setSubmissionRequirements(submissionRequirements.filter((r) => r.id !== id));
  };
  const updateSubmissionReq = (id: string, field: string, value: any) => {
    setSubmissionRequirements(
      submissionRequirements.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
    );
  };

  const [draggedReqId, setDraggedReqId] = useState<string | null>(null);
  const [dragOverReqId, setDragOverReqId] = useState<string | null>(null);

  const handleReorderSubmissionReq = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setSubmissionRequirements((prev) => {
      const sourceIndex = prev.findIndex((r) => r.id === sourceId);
      const targetIndex = prev.findIndex((r) => r.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1) return prev;
      const updated = [...prev];
      const [moved] = updated.splice(sourceIndex, 1);
      updated.splice(targetIndex, 0, moved);
      return updated;
    });
  };

  const [draggedQId, setDraggedQId] = useState<string | null>(null);
  const [dragOverQId, setDragOverQId] = useState<string | null>(null);

  const handleReorderQuestion = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setCustomQuestions((prev) => {
      const sourceIndex = prev.findIndex((q) => q.id === sourceId);
      const targetIndex = prev.findIndex((q) => q.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1) return prev;
      const updated = [...prev];
      const [moved] = updated.splice(sourceIndex, 1);
      updated.splice(targetIndex, 0, moved);
      return updated;
    });
  };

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

  const handleToggleRequireSubmission = (checked: boolean) => {
    setRequireSubmission(checked);
  };

  const handleToggleDuringReg = (checked: boolean) => {
    if (checked) {
      setSubmissionTiming((prev) => [
        ...prev.filter((t) => t !== 'DURING_REGISTRATION'),
        'DURING_REGISTRATION',
      ]);
      const hasDuring = submissionRequirements.some(
        (r) => (r.timing || 'DURING_REGISTRATION') === 'DURING_REGISTRATION',
      );
      if (!hasDuring) {
        setSubmissionRequirements((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).slice(2, 9),
            label: '',
            type: 'LINK',
            timing: 'DURING_REGISTRATION',
            deadline: null,
            required: true,
          },
        ]);
      }
    } else {
      setSubmissionTiming((prev) => prev.filter((t) => t !== 'DURING_REGISTRATION'));
    }
  };

  const handleToggleAfterReg = (checked: boolean) => {
    if (checked) {
      setSubmissionTiming((prev) => [
        ...prev.filter((t) => t !== 'AFTER_REGISTRATION'),
        'AFTER_REGISTRATION',
      ]);
      const hasAfter = submissionRequirements.some((r) => r.timing === 'AFTER_REGISTRATION');
      if (!hasAfter) {
        setSubmissionRequirements((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).slice(2, 9),
            label: '',
            type: 'LINK',
            timing: 'AFTER_REGISTRATION',
            deadline: null,
            required: true,
          },
        ]);
      }
    } else {
      setSubmissionTiming((prev) => prev.filter((t) => t !== 'AFTER_REGISTRATION'));
    }
  };

  useEffect(() => {
    const tooltips: Record<string, string> = {
      '.ql-size': 'Font Size',
      '.ql-header': 'Heading Style (Paragraph / H1 / H2 / H3)',
      '.ql-bold': 'Bold (Ctrl+B)',
      '.ql-italic': 'Italic (Ctrl+I)',
      '.ql-underline': 'Underline (Ctrl+U)',
      '.ql-strike': 'Strikethrough',
      '.ql-color': 'Text Color',
      '.ql-background': 'Background Highlight Color',
      '.ql-align': 'Text Alignment (Left / Center / Right / Justify)',
      '.ql-list[value="ordered"]': 'Numbered List',
      '.ql-list[value="bullet"]': 'Bulleted List',
      '.ql-link': 'Insert Web Link',
      '.ql-clean': 'Clear All Formatting',
    };

    const attachTooltips = () => {
      Object.entries(tooltips).forEach(([selector, title]) => {
        document.querySelectorAll(selector).forEach((el) => {
          if (!el.getAttribute('title')) {
            el.setAttribute('title', title);
            el.setAttribute('aria-label', title);
          }
        });
      });
    };

    const timeout = setTimeout(attachTooltips, 100);
    const interval = setInterval(attachTooltips, 500);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (showPreviewModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showPreviewModal]);

  useEffect(() => {
    const fetchGroups = async () => {
      if (isMockMode) {
        // Mock fallback if getEventGroups isn't in mockStore
        const mockGroups: MainEvent[] = [
          {
            id: 'communityDayAug26',
            tenureId: '2026-2027',
            name: "Community Day Aug'26",
            description: '',
            status: 'PUBLISHED',
            createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
            updatedAt: '',
          },
          {
            id: 'techFest26',
            tenureId: '2026-2027',
            name: 'Tech Fest 2026',
            description: '',
            status: 'PUBLISHED',
            createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
            updatedAt: '',
          },
          {
            id: 'sportsMeet26',
            tenureId: '2026-2027',
            name: 'Annual Sports Meet',
            description: '',
            status: 'PUBLISHED',
            createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
            updatedAt: '',
          },
        ];
        const sorted = [...mockGroups].sort((a, b) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return timeB - timeA;
        });
        setEventGroups(sorted);
        if (!initialData?.mainEventId && sorted.length > 0) {
          setMainEventId(sorted[0].id);
        }
      } else {
        try {
          const snap = await getDocs(getMainEventsCollectionRef(DEFAULT_TENURE_ID));
          const groups: MainEvent[] = [];
          snap.forEach((d) => groups.push({ id: d.id, ...d.data() } as MainEvent));

          // Sort descending: latest one at top, oldest one at bottom
          const sorted = groups.sort((a, b) => {
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            if (timeB !== timeA) return timeB - timeA;
            return b.id.localeCompare(a.id);
          });

          setEventGroups(sorted);
          if (sorted.length > 0 && !initialData?.mainEventId) {
            setMainEventId(sorted[0].id);
          }
        } catch (err) {
          console.error('Error fetching event groups', err);
        }
      }
    };
    fetchGroups();
  }, [initialData]);

  useEffect(() => {
    if (!initialData?.slug) {
      setSlug(
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      );
    }
  }, [name, initialData]);

  // Calculate default display order
  useEffect(() => {
    let isMounted = true;
    const calculateSmallestOrder = async () => {
      // Only auto-calculate for new events
      if (initialData?.id) return;

      const currentGroupId = mainEventId || 'communityDayAug26';
      let orders: number[] = [];

      if (isMockMode) {
        const allEvents = mockStore.getEvents();
        orders = allEvents
          .filter(
            (e) =>
              e.mainEventId === currentGroupId ||
              (!e.mainEventId && currentGroupId === 'communityDayAug26'),
          )
          .map((e) => Number(e.displayOrder) || 1);
      } else {
        try {
          const q = query(getEventsCollectionRef(DEFAULT_TENURE_ID, currentGroupId));
          const snap = await getDocs(q);
          orders = snap.docs.map((d) => Number(d.data().displayOrder) || 1);
        } catch (err) {
          console.error(err);
        }
      }

      if (isMounted) {
        let nextRank = 1;
        const taken = new Set(orders);
        while (taken.has(nextRank)) {
          nextRank++;
        }
        setDisplayOrder(String(nextRank));
      }
    };
    calculateSmallestOrder();
    return () => {
      isMounted = false;
    };
  }, [mainEventId, initialData?.id]);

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

  const validateForm = () => {
    setError(null);

    if (nameError) {
      setError(nameError);
      return null;
    }

    if (slugError) {
      setError(slugError);
      return null;
    }

    if (orderError) {
      setError(orderError);
      return null;
    }

    if (!category || category.length === 0) {
      setError('Please select at least one category for the event.');
      return null;
    }

    if (isHead && !communityOptions.some((c) => c.slug === communitySlug)) {
      setError('Choose which of your communities is organising this event.');
      return null;
    }

    try {
      let finalMainEventId = mainEventId;

      if (showNewMegaEventInput && newMegaEventName.trim()) {
        const generatedId = newMegaEventName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
        finalMainEventId = generatedId;
      }

      const parsedMaxPart = maximumParticipants ? parseInt(maximumParticipants, 10) : null;
      const parsedMinTeam =
        registrationType === 'TEAM' && minimumTeamSize ? parseInt(minimumTeamSize, 10) : null;
      const parsedMaxTeam =
        registrationType === 'TEAM' && maximumTeamSize ? parseInt(maximumTeamSize, 10) : null;
      const parsedDisplayOrder = displayOrder ? parseInt(displayOrder, 10) : 1;

      if (registrationType === 'TEAM') {
        if (!parsedMinTeam || parsedMinTeam <= 0) {
          setError('Minimum team size must be at least 1 and cannot be zero.');
          return null;
        }
        if (!parsedMaxTeam || parsedMaxTeam <= 0) {
          setError('Maximum team size must be at least 1 and cannot be zero.');
          return null;
        }
        if (parsedMinTeam > parsedMaxTeam) {
          setError('Minimum team size cannot be greater than Maximum team size.');
          return null;
        }
      }

      if (requireSubmission) {
        if (!submissionTiming || submissionTiming.length === 0) {
          setError('Please select at least one submission collection timing.');
          return null;
        }

        if (submissionTiming.includes('DURING_REGISTRATION')) {
          const duringReqs = submissionRequirements.filter(
            (r) => (r.timing || 'DURING_REGISTRATION') === 'DURING_REGISTRATION',
          );
          if (duringReqs.length === 0) {
            setError(
              'Please add at least one required field for "During Registration" submissions.',
            );
            return null;
          }
          if (duringReqs.some((r) => !r.label.trim())) {
            setError('Please enter a field label for all "During Registration" submissions.');
            return null;
          }
        }

        if (submissionTiming.includes('AFTER_REGISTRATION')) {
          const afterReqs = submissionRequirements.filter((r) => r.timing === 'AFTER_REGISTRATION');
          if (afterReqs.length === 0) {
            setError('Please add at least one required field for "After Registration" submissions.');
            return null;
          }
          if (afterReqs.some((r) => !r.label.trim())) {
            setError('Please enter a field label for all "After Registration" submissions.');
            return null;
          }
        }
      }

      if (venueType === 'LINK' && venue.trim() && !isValidUrl(venue.trim())) {
        setError('Please enter a valid meeting or platform link for Venue (e.g. https://meet.google.com/...).');
        return null;
      }

      if (coverImageUrl.trim() && !isValidUrl(coverImageUrl.trim())) {
        setError('Please enter a valid web link for Cover Image (e.g. https://images.unsplash.com/...).');
        return null;
      }

      if (rulebookUrl.trim() && !isValidUrl(rulebookUrl.trim())) {
        setError('Please enter a valid web link for Rulebook (e.g. https://drive.google.com/...).');
        return null;
      }

      if (hasGuests) {
        if (guests.length === 0) {
          setError('Please add at least one guest or disable the Guests toggle.');
          return null;
        }
        for (let i = 0; i < guests.length; i++) {
          const g = guests[i];
          if (!g.name || !g.name.trim()) {
            setError(`Please enter a name for Guest #${i + 1}.`);
            return null;
          }
          if (!g.designation || !g.designation.trim()) {
            setError(`Please enter a designation for Guest #${i + 1} (${g.name}).`);
            return null;
          }
          if (!g.about || !g.about.trim()) {
            setError(`Please enter an about / bio section for Guest #${i + 1} (${g.name}).`);
            return null;
          }
          if (g.about && g.about.length > 250) {
            setError(
              `About section for "${g.name}" exceeds the 250 character limit (${g.about.length}/250).`,
            );
            return null;
          }
          if (g.socialLinks && g.socialLinks.trim() && !isValidUrl(g.socialLinks.trim())) {
            setError(`Please enter a valid web link for Guest #${i + 1} (${g.name})'s social profile.`);
            return null;
          }
          if (g.photoUrl && g.photoUrl.trim() && !isValidUrl(g.photoUrl.trim())) {
            setError(`Please enter a valid web link for Guest #${i + 1} (${g.name})'s photo.`);
            return null;
          }
        }
      }

      const sanitizedQuestions = (customQuestions || []).map((q) => {
        if (q.type === 'radio' || q.type === 'checkbox') {
          return {
            ...q,
            options: (q.options || []).map((s: string) => s.trim()).filter(Boolean),
          };
        }
        return q;
      });

      const normalizedGuests = hasGuests
        ? guests.map((g) => ({
            ...g,
            socialLinks: g.socialLinks?.trim() && isValidUrl(g.socialLinks.trim()) ? normalizeUrl(g.socialLinks.trim()) : (g.socialLinks || ''),
            photoUrl: g.photoUrl?.trim() && isValidUrl(g.photoUrl.trim()) ? normalizeUrl(g.photoUrl.trim()) : (g.photoUrl || ''),
          }))
        : [];

      const validated = eventSchema.parse({
        name,
        mainEventId: finalMainEventId,
        slug,
        description,
        category,
        displayOrder: parsedDisplayOrder,
        startDateTime: new Date(startDateTime).toISOString(),
        endDateTime: new Date(endDateTime).toISOString(),
        registrationDeadline: new Date(registrationDeadline).toISOString(),
        venue: venueType === 'LINK' && venue.trim() && isValidUrl(venue.trim()) ? normalizeUrl(venue.trim()) : venue.trim(),
        venueType,
        registrationType,
        maximumParticipants: parsedMaxPart,
        minimumTeamSize: parsedMinTeam,
        maximumTeamSize: parsedMaxTeam,
        rulebookUrl: rulebookUrl.trim() && isValidUrl(rulebookUrl.trim()) ? normalizeUrl(rulebookUrl.trim()) : null,
        coverImageUrl: coverImageUrl.trim() && isValidUrl(coverImageUrl.trim()) ? normalizeUrl(coverImageUrl.trim()) : null,
        status: (status as EventStatus) || (initialData?.status as EventStatus) || 'DRAFT',
        customQuestions: sanitizedQuestions,
        requireSubmission,
        showOnWebsite,
        submissionTiming,
        submissionInstructions: duringSubmissionInstructions || afterSubmissionInstructions || null,
        duringSubmissionInstructions: duringSubmissionInstructions || null,
        afterSubmissionInstructions: afterSubmissionInstructions || null,
        submissionDeadline: submissionDeadline ? new Date(submissionDeadline).toISOString() : null,
        submissionRequirements: submissionRequirements.length > 0 ? submissionRequirements : [],
        hasGuests,
        guests: normalizedGuests,
      });

      return { ...validated, communitySlug: communitySlug || null };
    } catch (err: any) {
      if (err.errors && err.errors[0]?.message) {
        setError(err.errors[0].message);
      } else {
        setError(err.message || 'Validation error');
      }
      return null;
    }
  };

  const handleOpenPreview = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    const payload = validateForm();
    if (payload) {
      setValidatedPayload(payload);
      setShowPreviewModal(true);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleConfirmSubmit = async () => {
    if (!validatedPayload) return;
    if (!status) {
      setError('Please select an event status before saving.');
      return;
    }
    try {
      if (showNewMegaEventInput && newMegaEventName.trim() && !isMockMode) {
        const generatedId = newMegaEventName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
        const mainEventRef = doc(getMainEventsCollectionRef(DEFAULT_TENURE_ID), generatedId);
        await setDoc(mainEventRef, {
          id: generatedId,
          tenureId: DEFAULT_TENURE_ID,
          name: newMegaEventName,
          description: newMegaEventDescription,
          coverImageUrl: newMegaEventCoverImage || null,
          status: 'PUBLISHED',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      await onSubmit({ ...validatedPayload, status } as any);
      setShowPreviewModal(false);
    } catch (err: any) {
      setError(err.message || 'Failed to save event');
      setShowPreviewModal(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleOpenPreview();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <FormJumpBar
        parts={[
          { id: 'ef-festival', label: 'Festival' },
          { id: 'ef-about', label: 'About' },
          { id: 'ef-when', label: 'When' },
          { id: 'ef-poster', label: 'Poster' },
          { id: 'ef-entries', label: 'Entries' },
          { id: 'ef-guests', label: 'Guests' },
          { id: 'ef-questions', label: 'Questions' },
        ]}
      />

      {/* Parent Event Selection */}
      <div id="ef-festival" className="scroll-mt-32 space-y-4">
        <h3 className="ed-subhead text-ink flex items-center gap-2">
          <Layers className="w-4 h-4 text-brand" />
          <span>Festival</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-caption font-bold text-ink">
                Festival <span className="text-signal-danger">*</span>
              </label>
              {!canCreateParentEvent ? null : !showNewMegaEventInput ? (
                <button
                  type="button"
                  onClick={() => setShowNewMegaEventInput(true)}
                  className="text-micro font-bold text-accent hover:underline"
                >
                  + New festival
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowNewMegaEventInput(false)}
                  className="text-micro font-bold text-signal-danger hover:underline"
                >
                  Cancel
                </button>
              )}
            </div>

            {!showNewMegaEventInput ? (
              <select
                required
                value={mainEventId}
                onChange={(e) => setMainEventId(e.target.value)}
                className="ed-select"
              >
                <option value="" disabled>
                  Pick a festival
                </option>
                {eventGroups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="space-y-4 pt-1">
                <div>
                  <label className="block text-caption font-bold text-ink mb-1">
                    Festival name <span className="text-signal-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newMegaEventName}
                    onChange={(e) => setNewMegaEventName(e.target.value)}
                    placeholder="e.g. Kaziranga Fest 2026, Tech Week, Sports Meet"
                    className="ed-field"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-caption font-bold text-ink">Description</label>
                    <span
                      className={`text-caption font-mono font-bold ${newMegaEventDescription.length >= 215 ? 'text-signal-danger' : 'text-ink-faint'}`}
                    >
                      {newMegaEventDescription.length}/215
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    maxLength={215}
                    value={newMegaEventDescription}
                    onChange={(e) => setNewMegaEventDescription(e.target.value)}
                    placeholder="e.g. Annual inter-hostel cultural and technical championship (max 215 chars)..."
                    className="ed-field"
                  />
                </div>
                <div>
                  <label className="block text-caption font-bold text-ink mb-1">
                    Poster image
                  </label>
                  <input
                    type="url"
                    value={newMegaEventCoverImage}
                    onChange={(e) => setNewMegaEventCoverImage(e.target.value)}
                    placeholder="https://images.unsplash.com/... or Google Drive link"
                    className="ed-field"
                  />
                </div>
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="ev-community" className="block text-caption font-bold text-ink mb-1">
                Organised by {isHead && <span className="text-signal-danger">*</span>}
              </label>
              <select
                id="ev-community"
                value={communitySlug}
                onChange={(e) => setCommunitySlug(e.target.value)}
                required={isHead}
                disabled={isHead && communityOptions.length <= 1}
                className="ed-select"
              >
                {!isHead && <option value="">The house (no community)</option>}
                {communityOptions.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-caption font-bold text-ink mb-2">
              Categories <span className="text-signal-danger">*</span>
            </label>
            <div className="flex flex-wrap gap-3">
              {['Technical', 'Cultural', 'Sports', 'Other'].map((cat) => (
                <label key={cat} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={category.includes(cat)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setCategory([...category, cat]);
                      } else {
                        setCategory(category.filter((c) => c !== cat));
                      }
                    }}
                    className="text-ink-muted focus:ring-accent/30 rounded"
                  />
                  <span className="text-caption text-ink">{cat}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Basic Event Information */}
      <div id="ef-about" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
        <h3 className="ed-subhead text-ink">
          About the event
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Event name <span className="text-signal-danger">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Hackathon"
              className={`ed-field ${nameError ? 'border-signal-danger/25 focus:border-signal-danger/25 focus:ring-signal-danger/20' : ''}`}
            />
            {isCheckingName ? (
              <p className="text-caption text-ink-faint mt-1 flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-hairline border-t-transparent animate-spin" />
                Checking title availability...
              </p>
            ) : nameError ? (
              <p className="text-caption font-semibold text-signal-danger mt-1 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {nameError}
              </p>
            ) : name.trim() ? (
              <p className="text-caption font-semibold text-signal-live mt-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Event title is unique & available
              </p>
            ) : null}
          </div>

          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              URL Slug <span className="text-signal-danger">*</span>
            </label>
            <div className="relative">
              <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-faint" />
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="hackathon"
                className={`ed-field pl-9 font-mono ${slugError ? 'border-signal-danger/25 focus:border-signal-danger/25 focus:ring-signal-danger/20' : ''}`}
              />
            </div>
            {isCheckingSlug ? (
              <p className="text-caption text-ink-faint mt-1 flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-hairline border-t-transparent animate-spin" />
                Checking URL slug availability...
              </p>
            ) : slugError ? (
              <p className="text-caption font-semibold text-signal-danger mt-1 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {slugError}
              </p>
            ) : slug.trim() ? (
              <p className="text-caption font-semibold text-signal-live mt-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                URL slug is unique & available
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label className="block text-caption font-bold text-ink mb-1">
            Description <span className="text-signal-danger">*</span>
          </label>
          <RichDescriptionEditor
            value={description}
            onChange={setDescription}
            placeholder="Describe event rules, details, eligibility, schedule..."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Display Order Position <span className="text-signal-danger">*</span>
            </label>
            <div className="relative">
              <SortAsc className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-faint" />
              <input
                type="number"
                min={1}
                step={1}
                required
                value={displayOrder}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || parseInt(val, 10) >= 1) {
                    setDisplayOrder(val);
                  }
                }}
                placeholder="e.g. 1"
                className={`ed-field pl-9 font-mono ${orderError ? 'border-signal-danger/25 focus:border-signal-danger/25 focus:ring-signal-danger/20' : ''}`}
              />
            </div>
            {isCheckingOrder ? (
              <p className="text-caption text-ink-faint mt-1 flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-hairline border-t-transparent animate-spin" />
                Checking order position...
              </p>
            ) : orderError ? (
              <p className="text-caption font-semibold text-signal-danger mt-1 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {orderError}
              </p>
            ) : displayOrder && parseInt(displayOrder, 10) >= 1 ? (
              <p className="text-caption font-semibold text-signal-live mt-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Position #{displayOrder} is available (appears #{displayOrder} on event page)
              </p>
            ) : (
              <p className="text-micro text-ink-muted mt-1">
                Controls card sequence on the event page. Position 1 appears first, 2 appears
                second, etc.
              </p>
            )}
          </div>

          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Platform/Venue <span className="text-signal-danger">*</span>
            </label>
            <div className="space-y-1">
              <div className="relative flex items-center">
                <input
                  type={venueType === 'LINK' ? 'url' : 'text'}
                  required
                  value={venue}
                  onFocus={() => setVenueUrlError(false)}
                  onChange={(e) => {
                    setVenue(e.target.value);
                    if (venueUrlError) setVenueUrlError(false);
                  }}
                  onBlur={() => {
                    if (venueType === 'LINK') {
                      const trimmed = venue.trim();
                      if (trimmed) {
                        if (isValidUrl(trimmed)) {
                          setVenue(normalizeUrl(trimmed));
                          setVenueUrlError(false);
                        } else {
                          setVenueUrlError(true);
                        }
                      } else {
                        setVenueUrlError(false);
                      }
                    }
                  }}
                  placeholder={
                    venueType === 'LINK' ? 'e.g. https://meet.google.com/...' : 'e.g. SAC, Room 201'
                  }
                  className={cn(
                    'ed-field pr-24',
                    venueType === 'LINK' && venueUrlError && 'border-signal-danger focus:border-signal-danger'
                  )}
                />
                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center bg-surface-sunken p-0.5 rounded-lg border border-hairline">
                  <button
                    type="button"
                    onClick={() => {
                      setVenueType('LINK');
                      setVenueUrlError(false);
                    }}
                    className={`px-2.5 py-0.5 text-micro font-bold uppercase tracking-wider rounded-md transition-all ${
                      venueType === 'LINK'
                        ? 'bg-surface-raised text-ink shadow-sm border border-hairline/80 dark:bg-white/15 dark:text-white dark:border-white/15'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Link
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVenueType('TEXT');
                      setVenueUrlError(false);
                    }}
                    className={`px-2.5 py-0.5 text-micro font-bold uppercase tracking-wider rounded-md transition-all ${
                      venueType === 'TEXT'
                        ? 'bg-surface-raised text-ink shadow-sm border border-hairline/80 dark:bg-white/15 dark:text-white dark:border-white/15'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Text
                  </button>
                </div>
              </div>
              {venueType === 'LINK' && venueUrlError && (
                <p className="text-micro text-signal-danger flex items-center gap-1 animate-in fade-in duration-150">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  Please enter a valid meeting or platform link (e.g. https://meet.google.com/...)
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Schedule & Deadlines */}
      <div id="ef-when" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
        <h3 className="ed-subhead text-ink">
          When and how many
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Sign-ups close <span className="text-signal-danger">*</span>
            </label>
            <input
              type="datetime-local"
              required
              value={registrationDeadline}
              onChange={(e) => setRegistrationDeadline(e.target.value)}
              className="ed-field text-caption"
            />
          </div>

          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Starts <span className="text-signal-danger">*</span>
            </label>
            <input
              type="datetime-local"
              required
              value={startDateTime}
              onChange={(e) => setStartDateTime(e.target.value)}
              className="ed-field text-caption"
            />
          </div>

          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Ends <span className="text-signal-danger">*</span>
            </label>
            <input
              type="datetime-local"
              required
              value={endDateTime}
              onChange={(e) => setEndDateTime(e.target.value)}
              className="ed-field text-caption"
            />
          </div>
        </div>

        {registrationType === 'TEAM' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-caption font-bold text-ink mb-1">
                Who signs up <span className="text-signal-danger">*</span>
              </label>
              <select
                value={registrationType}
                onChange={(e) => setRegistrationType(e.target.value as RegistrationType)}
                className="ed-select"
              >
                <option value="INDIVIDUAL">One person</option>
                <option value="TEAM">A team</option>
              </select>
            </div>

            <div>
              <label className="block text-caption font-bold text-ink mb-1">
                Team Size (Min – Max) <span className="text-signal-danger">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="1"
                  required
                  value={minimumTeamSize}
                  onChange={(e) => setMinimumTeamSize(e.target.value)}
                  placeholder="Min (e.g. 2)"
                  className={`ed-field ${teamSizeError ? 'border-signal-danger/25 ring-1 ring-signal-danger/20' : ''}`}
                />
                <input
                  type="number"
                  min="1"
                  required
                  value={maximumTeamSize}
                  onChange={(e) => setMaximumTeamSize(e.target.value)}
                  placeholder="Max (e.g. 4)"
                  className={`ed-field ${teamSizeError ? 'border-signal-danger/25 ring-1 ring-signal-danger/20' : ''}`}
                />
              </div>
              {teamSizeError && (
                <p className="text-micro font-semibold text-signal-danger mt-1 flex items-center gap-1 animate-in fade-in duration-150">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{teamSizeError}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-caption font-bold text-ink mb-1">
                Most teams that can sign up (optional)
              </label>
              <input
                type="number"
                min="1"
                value={maximumParticipants}
                onChange={(e) => setMaximumParticipants(e.target.value)}
                placeholder="Leave blank for unlimited"
                className="ed-field"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-caption font-bold text-ink mb-1">
                Who signs up <span className="text-signal-danger">*</span>
              </label>
              <select
                value={registrationType}
                onChange={(e) => setRegistrationType(e.target.value as RegistrationType)}
                className="ed-select"
              >
                <option value="INDIVIDUAL">One person</option>
                <option value="TEAM">A team</option>
              </select>
            </div>

            <div>
              <label className="block text-caption font-bold text-ink mb-1">
                Most people who can sign up (optional)
              </label>
              <input
                type="number"
                min="1"
                value={maximumParticipants}
                onChange={(e) => setMaximumParticipants(e.target.value)}
                placeholder="Leave blank for unlimited"
                className="ed-field"
              />
            </div>
          </div>
        )}
      </div>

      {/* Media & Links */}
      <div id="ef-poster" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
        <h3 className="ed-subhead text-ink">
          Poster and rulebook
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-caption font-bold text-ink mb-1">Poster image</label>
            <UrlInput
              value={coverImageUrl}
              onChange={setCoverImageUrl}
              placeholder="https://images.unsplash.com/photo-..."
              errorMessage="Please enter a valid web link (e.g. https://images.unsplash.com/...)"
            />
          </div>

          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Rulebook Drive Link
            </label>
            <UrlInput
              value={rulebookUrl}
              onChange={setRulebookUrl}
              placeholder="https://drive.google.com/..."
              errorMessage="Please enter a valid web link (e.g. https://drive.google.com/...)"
            />
          </div>
        </div>
      </div>

      {/* Submissions Configuration */}
      <div id="ef-entries" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="ed-subhead text-ink">
              Entries to collect
            </h3>
            <p className="text-micro text-ink-muted mt-0.5">
              Collect links, files, or written responses from participants.
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={requireSubmission}
              onChange={(e) => handleToggleRequireSubmission(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-surface-sunken peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-hairline after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
          </label>
        </div>

        {requireSubmission && (
          <div className="p-4 bg-surface-sunken rounded-xl border border-hairline space-y-5 animate-in fade-in duration-200">
            {/* Timing Toggle (During vs After Registration) */}
            <div>
              <label className="block text-caption font-bold text-ink mb-2">
                Submission Timing <span className="text-signal-danger">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                    submissionTiming.includes('DURING_REGISTRATION')
                      ? 'border-hairline bg-surface-raised ring-2 ring-accent/20'
                      : 'border-hairline hover:bg-surface-raised'
                  }`}
                >
                  <input
                    type="checkbox"
                    name="submissionTiming"
                    value="DURING_REGISTRATION"
                    checked={submissionTiming.includes('DURING_REGISTRATION')}
                    onChange={(e) => handleToggleDuringReg(e.target.checked)}
                    className="mt-1 text-ink-muted focus:ring-accent/30 rounded"
                  />
                  <div>
                    <div className="text-caption font-bold font-display text-ink">
                      During Registration
                    </div>
                    <div className="text-micro text-ink-muted mt-0.5 leading-relaxed">
                      Collected directly inside the registration popup.
                    </div>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                    submissionTiming.includes('AFTER_REGISTRATION')
                      ? 'border-hairline bg-surface-raised ring-2 ring-accent/20'
                      : 'border-hairline hover:bg-surface-raised'
                  }`}
                >
                  <input
                    type="checkbox"
                    name="submissionTiming"
                    value="AFTER_REGISTRATION"
                    checked={submissionTiming.includes('AFTER_REGISTRATION')}
                    onChange={(e) => handleToggleAfterReg(e.target.checked)}
                    className="mt-1 text-ink-muted focus:ring-accent/30 rounded"
                  />
                  <div>
                    <div className="text-caption font-bold font-display text-ink">
                      After Registration
                    </div>
                    <div className="text-micro text-ink-muted mt-0.5 leading-relaxed">
                      Submitted or updated via participant dashboard.
                    </div>
                  </div>
                </label>
              </div>

              {submissionTiming.length === 0 && (
                <p className="text-caption text-signal-danger font-semibold mt-2">
                  Please select at least one collection timing (During Registration, After
                  Registration, or both).
                </p>
              )}
            </div>

            {/* Section 1: During Registration Deliverables */}
            {submissionTiming.includes('DURING_REGISTRATION') &&
              (() => {
                const duringReqs = submissionRequirements.filter(
                  (r) => (r.timing || 'DURING_REGISTRATION') === 'DURING_REGISTRATION',
                );
                return (
                  <div className="p-4 rounded-xl bg-surface-raised border border-hairline space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-hairline">
                      <div>
                        <h4 className="text-caption font-bold font-display text-ink flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-ink-muted" />
                          <span>During Registration</span>
                        </h4>
                        <p className="text-micro text-ink-muted">
                          Collected directly inside the registration popup.
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleAddSubmissionReq('DURING_REGISTRATION')}
                        leftIcon={<Plus className="w-3 h-3" />}
                      >
                        Add Field
                      </Button>
                    </div>

                    {/* Deadline indicator banner */}
                    <div className="p-2.5 rounded-lg bg-surface-sunken border border-hairline text-caption text-ink-muted flex items-center justify-between">
                      <span className="font-semibold">Deadline:</span>
                      <span className="font-mono text-ink font-bold">
                        Registration Deadline{' '}
                        {registrationDeadline
                          ? `(${new Date(registrationDeadline).toLocaleString()})`
                          : ''}
                      </span>
                    </div>

                    {/* Field List for During Registration */}
                    <div className="space-y-2.5">
                      {duringReqs.map((req) => (
                        <div
                          key={req.id}
                          draggable={duringReqs.length > 1}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', req.id);
                            setDraggedReqId(req.id);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragOverReqId !== req.id) setDragOverReqId(req.id);
                          }}
                          onDragLeave={() => {
                            if (dragOverReqId === req.id) setDragOverReqId(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const sourceId = e.dataTransfer.getData('text/plain') || draggedReqId;
                            if (sourceId) handleReorderSubmissionReq(sourceId, req.id);
                            setDraggedReqId(null);
                            setDragOverReqId(null);
                          }}
                          onDragEnd={() => {
                            setDraggedReqId(null);
                            setDragOverReqId(null);
                          }}
                          className={`p-3.5 bg-surface-sunken rounded-xl border relative group transition-all duration-150 flex items-center gap-2.5 ${
                            dragOverReqId === req.id && draggedReqId !== req.id
                              ? 'border-hairline ring-2 ring-accent/20 bg-surface-sunken scale-[1.01]'
                              : 'border-hairline'
                          } ${draggedReqId === req.id ? 'opacity-40 border-dashed' : ''}`}
                        >
                          {duringReqs.length > 1 && (
                            <div
                              className="cursor-grab active:cursor-grabbing text-ink-faint hover:text-ink-faint p-1 -ml-1 select-none transition-colors shrink-0"
                              title="Drag to reposition"
                            >
                              <GripVertical className="w-4 h-4" />
                            </div>
                          )}

                          {duringReqs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSubmissionReq(req.id)}
                              className="absolute top-2.5 right-2.5 p-1.5 text-signal-danger hover:bg-signal-danger/10 hover:text-signal-danger rounded-lg transition-colors"
                              title="Delete field"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}

                          <div
                            className={`grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center flex-1 ${duringReqs.length > 1 ? 'pr-8' : ''}`}
                          >
                            <div className="sm:col-span-6">
                              <label className="block text-micro font-bold text-ink-muted mb-1">
                                Field Label <span className="text-signal-danger">*</span>
                              </label>
                              <input
                                type="text"
                                required
                                value={req.label}
                                onChange={(e) =>
                                  updateSubmissionReq(req.id, 'label', e.target.value)
                                }
                                placeholder={
                                  req.type === 'LINK'
                                    ? 'e.g. GitHub Repo, Figma Design, Drive Link, Demo Video'
                                    : 'e.g. Project Abstract, Solution Summary, Team Bio'
                                }
                                className="ed-field text-caption py-1.5"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <label className="block text-micro font-bold text-ink-muted mb-1">
                                Format
                              </label>
                              <select
                                value={req.type}
                                onChange={(e) =>
                                  updateSubmissionReq(req.id, 'type', e.target.value)
                                }
                                className="ed-select text-caption py-1.5"
                              >
                                <option value="LINK">URL Link</option>
                                <option value="TEXT">Text Notes</option>
                              </select>
                            </div>
                            <div className="sm:col-span-2 flex items-center pt-4 sm:pt-4">
                              <label className="flex items-center gap-1.5 cursor-pointer text-caption font-semibold text-ink select-none">
                                <input
                                  type="checkbox"
                                  checked={req.required !== false}
                                  onChange={(e) =>
                                    updateSubmissionReq(req.id, 'required', e.target.checked)
                                  }
                                  className="w-4 h-4 rounded border-hairline text-ink-muted focus:ring-accent/30 bg-surface-raised"
                                />
                                <span>Required</span>
                              </label>
                            </div>
                          </div>
                        </div>
                      ))}

                      {duringReqs.length === 0 && (
                        <div className="text-caption text-ink-faint italic p-3 text-center border border-dashed border-hairline rounded-xl">
                          No fields added for During Registration. Click"+ Add Field" above to add
                          submission fields.
                        </div>
                      )}
                    </div>

                    {/* Submission Instructions for During Registration */}
                    <div className="pt-2 border-t border-hairline">
                      <label className="block text-caption font-bold text-ink mb-1">
                        Instructions & Guidelines
                      </label>
                      <textarea
                        rows={2}
                        value={duringSubmissionInstructions}
                        onChange={(e) => setDuringSubmissionInstructions(e.target.value)}
                        placeholder='e.g. Ensure sharing permissions are set to "Anyone with the link can view".'
                        className="ed-field text-caption"
                      />
                    </div>
                  </div>
                );
              })()}

            {/* Section 2: After Registration Deliverables */}
            {submissionTiming.includes('AFTER_REGISTRATION') &&
              (() => {
                const afterReqs = submissionRequirements.filter(
                  (r) => r.timing === 'AFTER_REGISTRATION',
                );
                return (
                  <div className="p-4 rounded-xl bg-surface-raised border border-hairline space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-hairline">
                      <div>
                        <h4 className="text-caption font-bold font-display text-ink flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-ink-muted" />
                          <span>After Registration</span>
                        </h4>
                        <p className="text-micro text-ink-muted">
                          Submitted or updated via participant dashboard.
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleAddSubmissionReq('AFTER_REGISTRATION')}
                        leftIcon={<Plus className="w-3 h-3" />}
                      >
                        Add Field
                      </Button>
                    </div>

                    {/* Submission Deadline Picker */}
                    <div>
                      <label className="block text-caption font-bold text-ink mb-1">
                        Submission Deadline
                      </label>
                      <input
                        type="datetime-local"
                        value={submissionDeadline}
                        onChange={(e) => setSubmissionDeadline(e.target.value)}
                        className="ed-field text-caption"
                      />
                      <span className="text-micro text-ink-faint">
                        Defaults to event start date (
                        {startDateTime
                          ? new Date(startDateTime).toLocaleString()
                          : 'event start date'}
                        ) if left blank.
                      </span>
                    </div>

                    {/* Field List for After Registration */}
                    <div className="space-y-2.5 pt-1">
                      {afterReqs.map((req) => (
                        <div
                          key={req.id}
                          draggable={afterReqs.length > 1}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', req.id);
                            setDraggedReqId(req.id);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragOverReqId !== req.id) setDragOverReqId(req.id);
                          }}
                          onDragLeave={() => {
                            if (dragOverReqId === req.id) setDragOverReqId(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const sourceId = e.dataTransfer.getData('text/plain') || draggedReqId;
                            if (sourceId) handleReorderSubmissionReq(sourceId, req.id);
                            setDraggedReqId(null);
                            setDragOverReqId(null);
                          }}
                          onDragEnd={() => {
                            setDraggedReqId(null);
                            setDragOverReqId(null);
                          }}
                          className={`p-3.5 bg-surface-sunken rounded-xl border relative group transition-all duration-150 flex items-center gap-2.5 ${
                            dragOverReqId === req.id && draggedReqId !== req.id
                              ? 'border-hairline ring-2 ring-accent/20 bg-surface-sunken scale-[1.01]'
                              : 'border-hairline'
                          } ${draggedReqId === req.id ? 'opacity-40 border-dashed' : ''}`}
                        >
                          {afterReqs.length > 1 && (
                            <div
                              className="cursor-grab active:cursor-grabbing text-ink-faint hover:text-ink-faint p-1 -ml-1 select-none transition-colors shrink-0"
                              title="Drag to reposition"
                            >
                              <GripVertical className="w-4 h-4" />
                            </div>
                          )}

                          {afterReqs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSubmissionReq(req.id)}
                              className="absolute top-2.5 right-2.5 p-1.5 text-signal-danger hover:bg-signal-danger/10 hover:text-signal-danger rounded-lg transition-colors"
                              title="Delete field"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}

                          <div
                            className={`grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center flex-1 ${afterReqs.length > 1 ? 'pr-8' : ''}`}
                          >
                            <div className="sm:col-span-6">
                              <label className="block text-micro font-bold text-ink-muted mb-1">
                                Field Label <span className="text-signal-danger">*</span>
                              </label>
                              <input
                                type="text"
                                required
                                value={req.label}
                                onChange={(e) =>
                                  updateSubmissionReq(req.id, 'label', e.target.value)
                                }
                                placeholder={
                                  req.type === 'LINK'
                                    ? 'e.g. Final GitHub Repo, Deployment URL, Figma Link'
                                    : 'e.g. Final Report Summary, Submission Notes, Change Log'
                                }
                                className="ed-field text-caption py-1.5"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <label className="block text-micro font-bold text-ink-muted mb-1">
                                Format
                              </label>
                              <select
                                value={req.type}
                                onChange={(e) =>
                                  updateSubmissionReq(req.id, 'type', e.target.value)
                                }
                                className="ed-select text-caption py-1.5"
                              >
                                <option value="LINK">URL Link</option>
                                <option value="TEXT">Text Notes</option>
                              </select>
                            </div>
                            <div className="sm:col-span-2 flex items-center pt-4 sm:pt-4">
                              <label className="flex items-center gap-1.5 cursor-pointer text-caption font-semibold text-ink select-none">
                                <input
                                  type="checkbox"
                                  checked={req.required !== false}
                                  onChange={(e) =>
                                    updateSubmissionReq(req.id, 'required', e.target.checked)
                                  }
                                  className="w-4 h-4 rounded border-hairline text-ink-muted focus:ring-accent/30 bg-surface-raised"
                                />
                                <span>Required</span>
                              </label>
                            </div>
                          </div>
                        </div>
                      ))}

                      {afterReqs.length === 0 && (
                        <div className="text-caption text-ink-faint italic p-3 text-center border border-dashed border-hairline rounded-xl">
                          No fields added for After Registration. Click"+ Add Field" above to add
                          submission fields.
                        </div>
                      )}
                    </div>

                    {/* Submission Instructions for After Registration */}
                    <div className="pt-2 border-t border-hairline">
                      <label className="block text-caption font-bold text-ink mb-1">
                        Instructions & Guidelines
                      </label>
                      <textarea
                        rows={2}
                        value={afterSubmissionInstructions}
                        onChange={(e) => setAfterSubmissionInstructions(e.target.value)}
                        placeholder="e.g. Submit public repositories or demo links before the deadline."
                        className="ed-field text-caption"
                      />
                    </div>
                  </div>
                );
              })()}
          </div>
        )}
      </div>

      {/* Guests & Speakers Section */}
      <div id="ef-guests" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="ed-subhead text-ink flex items-center gap-2">
              <span>Guests and judges</span>
            </h3>
            <p className="text-micro text-ink-muted mt-0.5">People who will judge or speak, shown on the event page.</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={hasGuests}
              onChange={(e) => handleToggleHasGuests(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-surface-sunken peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-hairline after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
          </label>
        </div>

        {hasGuests && (
          <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-caption font-semibold text-ink-muted">
                Guests List ({guests.length})
              </span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={handleAddGuest}
              >
                Add Guest
              </Button>
            </div>

            <div className="space-y-3">
              {guests.map((guest) => (
                <div
                  key={guest.id}
                  draggable={guests.length > 1}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', guest.id);
                    setDraggedGuestId(guest.id);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverGuestId !== guest.id) setDragOverGuestId(guest.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverGuestId === guest.id) setDragOverGuestId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const sourceId = e.dataTransfer.getData('text/plain') || draggedGuestId;
                    if (sourceId) handleReorderGuest(sourceId, guest.id);
                    setDraggedGuestId(null);
                    setDragOverGuestId(null);
                  }}
                  onDragEnd={() => {
                    setDraggedGuestId(null);
                    setDragOverGuestId(null);
                  }}
                  className={`p-4 bg-surface-sunken rounded-xl border relative group transition-all duration-150 flex items-center gap-2.5 ${
                    dragOverGuestId === guest.id && draggedGuestId !== guest.id
                      ? 'border-hairline ring-2 ring-accent/20 bg-surface-sunken scale-[1.01]'
                      : 'border-hairline'
                  } ${draggedGuestId === guest.id ? 'opacity-40 border-dashed' : ''}`}
                >
                  {guests.length > 1 && (
                    <div
                      className="cursor-grab active:cursor-grabbing text-ink-faint hover:text-ink-faint p-1 -ml-1 select-none transition-colors shrink-0"
                      title="Drag to reposition"
                    >
                      <GripVertical className="w-4 h-4" />
                    </div>
                  )}

                  <div className="flex-1 space-y-3">
                    {guests.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveGuest(guest.id)}
                        className="absolute top-3 right-3 p-1.5 text-signal-danger hover:bg-signal-danger/10 hover:text-signal-danger rounded-lg transition-colors"
                        title="Delete guest"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}

                    <div
                      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 ${guests.length > 1 ? 'pr-8' : ''}`}
                    >
                      <div>
                        <label className="block text-micro font-bold text-ink-muted mb-1">
                          Name <span className="text-signal-danger">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={guest.name}
                          onChange={(e) => updateGuest(guest.id, 'name', e.target.value)}
                          placeholder="e.g. Dr. Jane Doe"
                          className="ed-field text-caption py-1.5"
                        />
                      </div>
                      <div>
                        <label className="block text-micro font-bold text-ink-muted mb-1">
                          Designation <span className="text-signal-danger">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={guest.designation || ''}
                          onChange={(e) => updateGuest(guest.id, 'designation', e.target.value)}
                          placeholder="e.g. VP @ Tech / Keynote Speaker"
                          className="ed-field text-caption py-1.5"
                        />
                      </div>
                      <div>
                        <label className="block text-micro font-bold text-ink-muted mb-1">
                          Social Link
                        </label>
                        <UrlInput
                          value={guest.socialLinks || ''}
                          onChange={(val) => updateGuest(guest.id, 'socialLinks', val)}
                          placeholder="e.g. https://linkedin.com/in/..."
                          errorMessage="Invalid web link"
                          className="text-caption py-1.5"
                        />
                      </div>
                      <div>
                        <label className="block text-micro font-bold text-ink-muted mb-1">
                          Photo Link
                        </label>
                        <UrlInput
                          value={guest.photoUrl || ''}
                          onChange={(val) => updateGuest(guest.id, 'photoUrl', val)}
                          placeholder="https://images.unsplash.com/..."
                          errorMessage="Invalid web link"
                          className="text-caption py-1.5"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-micro font-bold text-ink-muted">
                          About <span className="text-signal-danger">*</span>
                        </label>
                        <span
                          className={`text-micro font-mono font-bold ${(guest.about || '').length >= 250 ? 'text-signal-danger' : 'text-ink-faint'}`}
                        >
                          {(guest.about || '').length}/250
                        </span>
                      </div>
                      <textarea
                        rows={2}
                        required
                        maxLength={250}
                        value={guest.about || ''}
                        onChange={(e) => updateGuest(guest.id, 'about', e.target.value)}
                        placeholder="e.g. AI researcher and technology leader with 15+ years experience in distributed systems."
                        className="ed-field text-caption"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Custom Questions Builder */}
      <div id="ef-questions" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
        <div className="flex items-start sm:items-center justify-between gap-4 flex-col sm:flex-row">
          <div>
            <h3 className="ed-subhead text-ink">
              Extra questions
            </h3>
            <p className="text-micro text-ink-muted mt-0.5">
              Add custom questions for participants during registration.
            </p>
            <div className="mt-2 text-caption text-ink bg-surface-sunken px-3 py-2 rounded-lg border border-hairline">
              <span className="font-bold text-ink">Default fields:</span> Name, Email, Phone,
              Region, Level, and Programme.
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={handleAddQuestion}
            className="shrink-0"
          >
            Add Question
          </Button>
        </div>

        {customQuestions.map((q, idx) => (
          <div
            key={q.id}
            draggable={customQuestions.length > 1}
            onDragStart={(e) => {
              e.dataTransfer.setData('text/plain', q.id);
              setDraggedQId(q.id);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverQId !== q.id) setDragOverQId(q.id);
            }}
            onDragLeave={() => {
              if (dragOverQId === q.id) setDragOverQId(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              const sourceId = e.dataTransfer.getData('text/plain') || draggedQId;
              if (sourceId) handleReorderQuestion(sourceId, q.id);
              setDraggedQId(null);
              setDragOverQId(null);
            }}
            onDragEnd={() => {
              setDraggedQId(null);
              setDragOverQId(null);
            }}
            className={`p-4 bg-surface-sunken rounded-xl border relative group transition-all duration-150 flex items-center gap-2.5 ${
              dragOverQId === q.id && draggedQId !== q.id
                ? 'border-hairline ring-2 ring-accent/20 bg-surface-sunken scale-[1.01]'
                : 'border-hairline'
            } ${draggedQId === q.id ? 'opacity-40 border-dashed' : ''}`}
          >
            {customQuestions.length > 1 && (
              <div
                className="cursor-grab active:cursor-grabbing text-ink-faint hover:text-ink-faint p-1 -ml-1 select-none transition-colors shrink-0"
                title="Drag to reposition"
              >
                <GripVertical className="w-4 h-4" />
              </div>
            )}

            <div className="flex-1 space-y-3">
              <button
                type="button"
                onClick={() => handleRemoveQuestion(q.id)}
                className="absolute top-3 right-3 p-1.5 text-signal-danger hover:bg-signal-danger/10 hover:text-signal-danger rounded-lg transition-colors"
                title="Delete question"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pr-10">
                <div className="sm:col-span-6">
                  <label className="block text-caption font-bold text-ink-muted tracking-wider mb-1">
                    Question <span className="text-signal-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={q.question}
                    onChange={(e) => updateQuestion(q.id, 'question', e.target.value)}
                    placeholder={
                      q.type === 'textarea'
                        ? 'e.g. Describe your project proposal or abstract...'
                        : q.type === 'radio'
                          ? 'e.g. Select your preferred workshop track / slot'
                          : q.type === 'checkbox'
                            ? 'e.g. Select all technical skills / tools you know'
                            : 'e.g. GitHub Username, T-shirt Size, Roll Number'
                    }
                    className="ed-field text-caption"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-caption font-bold text-ink-muted tracking-wider mb-1">
                    Format
                  </label>
                  <select
                    value={q.type}
                    onChange={(e) => updateQuestion(q.id, 'type', e.target.value)}
                    className="ed-select text-caption py-2"
                  >
                    <option value="text">Short Text</option>
                    <option value="textarea">Paragraph</option>
                    <option value="radio">Multiple Choice (Radio)</option>
                    <option value="checkbox">Checkboxes</option>
                  </select>
                </div>
                <div className="sm:col-span-2 flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={q.required}
                      onChange={(e) => updateQuestion(q.id, 'required', e.target.checked)}
                      className="w-4 h-4 rounded border-hairline text-ink-muted focus:ring-accent/30 bg-surface-raised"
                    />
                    <span className="text-caption font-bold text-ink">Required</span>
                  </label>
                </div>
              </div>

              {(q.type === 'radio' || q.type === 'checkbox') && (
                <div className="pt-3 border-t border-hairline/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-caption font-semibold text-ink-muted">
                      Choices <span className="text-signal-danger">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleAddOption(q.id)}
                      className="inline-flex items-center gap-1 text-caption font-bold text-accent hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Option</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(!q.options || q.options.length === 0 ? [''] : q.options).map(
                      (opt: string, optIdx: number) => {
                        const isDragging = draggedOpt?.qId === q.id && draggedOpt?.index === optIdx;
                        const isDragOver =
                          dragOverOpt?.qId === q.id && dragOverOpt?.index === optIdx && !isDragging;
                        const hasMultipleOpts = (q.options || []).length > 1;

                        return (
                          <div
                            key={optIdx}
                            draggable={hasMultipleOpts}
                            onDragStart={(e) => {
                              e.stopPropagation();
                              e.dataTransfer.setData(
                                'text/plain',
                                JSON.stringify({ qId: q.id, index: optIdx }),
                              );
                              setDraggedOpt({ qId: q.id, index: optIdx });
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (
                                draggedOpt?.qId === q.id &&
                                (dragOverOpt?.index !== optIdx || dragOverOpt?.qId !== q.id)
                              ) {
                                setDragOverOpt({ qId: q.id, index: optIdx });
                              }
                            }}
                            onDragLeave={(e) => {
                              e.stopPropagation();
                              if (dragOverOpt?.qId === q.id && dragOverOpt?.index === optIdx) {
                                setDragOverOpt(null);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (draggedOpt && draggedOpt.qId === q.id) {
                                handleReorderOption(q.id, draggedOpt.index, optIdx);
                              }
                              setDraggedOpt(null);
                              setDragOverOpt(null);
                            }}
                            onDragEnd={(e) => {
                              e.stopPropagation();
                              setDraggedOpt(null);
                              setDragOverOpt(null);
                            }}
                            className={`flex items-center gap-2 transition-all duration-150 rounded-xl p-1 -m-1 ${
                              isDragOver ? 'ring-2 ring-accent/40 bg-accent-soft scale-[1.01]' : ''
                            } ${isDragging ? 'opacity-40 border-dashed' : ''}`}
                          >
                            {hasMultipleOpts && (
                              <div
                                className="cursor-grab active:cursor-grabbing text-ink-faint hover:text-ink-faint p-0.5 select-none transition-colors shrink-0"
                                title="Drag to reposition option"
                              >
                                <GripVertical className="w-3.5 h-3.5" />
                              </div>
                            )}

                            <span className="w-5 text-center text-caption font-mono text-ink-faint shrink-0">
                              {optIdx + 1}.
                            </span>
                            <input
                              type="text"
                              required
                              value={opt}
                              onChange={(e) => handleUpdateOption(q.id, optIdx, e.target.value)}
                              placeholder={`Option ${optIdx + 1}`}
                              className="ed-field text-caption py-1.5 flex-1"
                            />
                            {q.options && q.options.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveOption(q.id, optIdx)}
                                className="p-1.5 text-signal-danger hover:text-signal-danger hover:bg-signal-danger/10 rounded-lg shrink-0 transition-colors"
                                title="Delete option"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      },
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {customQuestions.length === 0 && (
          <div className="text-caption text-ink-faint italic p-4 text-center border border-dashed border-hairline rounded-xl">
            No custom questions added.
          </div>
        )}
      </div>

      {/* Actions stay reachable: this form is far taller than a screen. On
          phones the bar floats just above the tab bar, one line: a quiet
          Cancel and a wide primary button in thumb reach. */}
      <div
        className="sticky bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-20 flex items-center gap-2
          rounded-[16px] border border-hairline bg-surface-raised/95 p-2 backdrop-blur-xl
          md:bottom-0 md:-mx-6 md:-mb-6 md:rounded-none md:rounded-b-[16px] md:border-x-0 md:border-b-0 md:px-6 md:py-4"
      >
        <button
          type="button"
          onClick={() => router.back()}
          disabled={isLoading}
          className="h-11 shrink-0 rounded-[8px] px-4 text-[0.875rem] font-semibold text-ink-muted hover:bg-surface-sunken hover:text-ink disabled:opacity-50"
        >
          Cancel
        </button>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="flex-1 md:ml-auto md:flex-none"
          leftIcon={<CheckCircle2 className="w-4 h-4" />}
          isLoading={isLoading}
        >
          Preview and save
        </Button>
      </div>

      {/* Live Event Preview Modal */}
      {showPreviewModal && validatedPayload && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          {/* Full Screen Blur Backdrop */}
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
            onClick={() => setShowPreviewModal(false)}
          />

          {/* Modal Dialog */}
          <div className="relative z-10 bg-surface-raised border border-hairline rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden my-auto animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-hairline flex items-center justify-between bg-surface-raised backdrop-blur-sm shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand text-ink-invert shadow-sm">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold font-display text-ink">
                    Live Event Preview
                  </h2>
                  <p className="text-caption text-ink-muted">
                    This is how the activity page will look to participants and house members.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <EventStatusBadge
                  status={validatedPayload.status}
                  registrationDeadline={validatedPayload.registrationDeadline}
                />
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="p-1.5 text-ink-faint hover:text-ink hover: hover:bg-surface-sunken rounded-xl transition-colors cursor-pointer"
                  title="Close preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
              {showNewMegaEventInput && newMegaEventName.trim() && (
                <div className="space-y-3">
                  <h3 className="text-micro font-semibold font-display text-accent pl-1">
                    New Mega Event Preview
                  </h3>
                  <div className="relative rounded-2xl overflow-hidden bg-surface-sunken shadow-md h-32 sm:h-40 border-2 border-accent/40">
                    <img
                      src={
                        getOptimizedImageUrl(newMegaEventCoverImage) ||
                        'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80'
                      }
                      alt={newMegaEventName}
                      className="w-full h-full object-cover opacity-60 mix-blend-overlay"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-stage via-stage/60 to-transparent" />
                    <div className="absolute inset-0 p-4 sm:p-5 flex flex-col justify-end">
                      <div className="inline-flex items-center gap-2 mb-2">
                        <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent border border-accent/40 text-micro font-bold uppercase tracking-wider font-display">
                          Mega Event Collection
                        </span>
                      </div>
                      <h2 className="text-lg sm:text-2xl font-black font-display text-ink-invert leading-tight">
                        {newMegaEventName}
                      </h2>
                      {newMegaEventDescription && (
                        <p className="text-caption text-ink-invert/70 mt-1 line-clamp-1">
                          {newMegaEventDescription}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-center -my-2 relative z-10">
                    <div className="bg-surface-sunken rounded-full p-1 border border-hairline shadow-sm">
                      <LinkIcon className="w-4 h-4 text-ink-faint" />
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-Event Preview Header */}
              {showNewMegaEventInput && newMegaEventName.trim() && (
                <h3 className="text-micro font-semibold font-display text-ink-muted pl-1 mt-6">
                  Sub-Event Preview
                </h3>
              )}

              {/* Hero Banner */}
              <div className="relative rounded-2xl overflow-hidden bg-surface-sunken border border-hairline shadow-lg h-56 sm:h-72">
                <img
                  src={
                    getOptimizedImageUrl(validatedPayload.coverImageUrl) ||
                    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80'
                  }
                  alt={validatedPayload.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-stage via-stage/60 to-transparent" />

                <div className="absolute bottom-5 left-5 right-5 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-lg bg-black/60 backdrop-blur-sm text-white text-caption font-bold border border-white/20 font-display">
                      {Array.isArray(validatedPayload.category)
                        ? validatedPayload.category.join(', ')
                        : validatedPayload.category}
                    </span>
                    <span className="px-3 py-1 rounded-lg bg-surface-sunken backdrop-blur-sm text-accent text-caption font-bold border border-accent/40">
                      Position #{validatedPayload.displayOrder}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-3xl font-display font-black text-ink-invert leading-tight">
                    {validatedPayload.name}
                  </h1>
                  <p className="text-caption text-ink-invert/80 font-mono">
                    URL: /events/{validatedPayload.mainEventId}/subevents/{validatedPayload.slug}
                  </p>
                </div>
              </div>

              {/* 2-Column Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Left 2 Cols: Main Information */}
                <div className="md:col-span-2 space-y-6">
                  {/* Description Box */}
                  <Card className="p-5 space-y-3">
                    <h3 className="ed-subhead text-ink">
                      About the Activity
                    </h3>
                    <div
                      className="text-caption sm:text-sm text-ink leading-relaxed break-words overflow-x-auto prose prose-sm dark:prose-invert max-w-none"
                      dangerouslySetInnerHTML={{ __html: typeof window === 'undefined' ? '' : sanitizeHtml(validatedPayload.description || '') }}
                    />

                    {validatedPayload.rulebookUrl && (
                      <div className="pt-3 border-t border-hairline">
                        <a
                          href={validatedPayload.rulebookUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-sunken text-ink text-caption font-bold hover:bg-surface-sunken transition-colors border border-hairline"
                        >
                          <FileText className="w-3.5 h-3.5 text-brand" />
                          <span>Official Rulebook PDF</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </Card>

                  {/* Distinguished Guests / Speakers Preview */}
                  {validatedPayload.hasGuests &&
                    validatedPayload.guests &&
                    validatedPayload.guests.length > 0 && (
                      <Card className="p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="ed-subhead text-ink flex items-center gap-2">
                            <UserCheck className="w-4 h-4 text-accent" />
                            <span>Guests & Speakers ({validatedPayload.guests.length})</span>
                          </h3>
                          <span className="text-caption text-ink-faint italic">Preview Mode</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {validatedPayload.guests.map((g: any, gIdx: number) => (
                            <div
                              key={g.id || gIdx}
                              className="p-3.5 rounded-xl bg-surface-raised border border-hairline/80 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {g.photoUrl ? (
                                    <img
                                      src={getOptimizedImageUrl(g.photoUrl) || g.photoUrl}
                                      alt={g.name}
                                      className="w-10 h-10 rounded-full object-cover border border-hairline shrink-0"
                                      onError={(e) => {
                                        (e.target as HTMLElement).style.display = 'none';
                                      }}
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-full bg-brand-soft flex items-center justify-center text-accent font-bold text-caption shrink-0 border border-hairline">
                                      {g.name ? (
                                        g.name.charAt(0).toUpperCase()
                                      ) : (
                                        <UserCheck className="w-4 h-4" />
                                      )}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <h4 className="text-caption font-bold text-ink truncate">
                                      {g.name}
                                    </h4>
                                    {g.designation && (
                                      <p className="text-caption font-semibold text-accent truncate">
                                        {g.designation}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                {g.socialLinks && (
                                  <a
                                    href={g.socialLinks}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1 text-ink-muted hover:text-ink-muted dark:hover:text-white shrink-0"
                                    title="View Profile / Socials"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                              {g.about && (
                                <p className="text-caption text-ink-muted/80 leading-relaxed line-clamp-3">
                                  {g.about}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </Card>
                    )}

                  {/* Project Deliverable / Submission Preview */}
                  {validatedPayload.requireSubmission && (
                    <Card className="p-5 space-y-3 border-signal-live/30 bg-signal-live/10">
                      <div className="flex items-center gap-2">
                        <UploadCloud className="w-4 h-4 text-signal-live" />
                        <h3 className="text-sm font-bold font-display text-signal-live">
                          Project Submission Required (
                          {validatedPayload.submissionType === 'LINK'
                            ? 'URL Link'
                            : 'Text Solution'}
                          )
                        </h3>
                      </div>
                      <p className="text-caption text-ink-muted/90 leading-relaxed">
                        {validatedPayload.submissionInstructions ||
                          'Participants must submit their project deliverables according to event guidelines.'}
                      </p>
                      <div className="text-caption text-signal-live font-semibold">
                        Timing:{' '}
                        {validatedPayload.submissionTiming === 'DURING_REGISTRATION'
                          ? 'Collected During Registration Form'
                          : 'Submitted on "My Registrations" portal after registering'}
                      </div>
                    </Card>
                  )}

                  {/* Custom Registration Questions Preview */}
                  {validatedPayload.customQuestions &&
                    validatedPayload.customQuestions.length > 0 && (
                      <Card className="p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="ed-subhead text-ink">
                            Questions ({validatedPayload.customQuestions.length})
                          </h3>
                          <span className="text-caption text-ink-faint italic">Preview Mode</span>
                        </div>

                        <div className="space-y-3.5">
                          {validatedPayload.customQuestions.map((q: any, qIdx: number) => (
                            <div
                              key={q.id || qIdx}
                              className="p-3.5 rounded-xl bg-surface-raised border border-hairline/80 space-y-2"
                            >
                              <label className="block text-caption font-bold text-ink">
                                {qIdx + 1}. {q.question}{' '}
                                {q.required && <span className="text-signal-danger">*</span>}
                              </label>

                              {q.type === 'text' && (
                                <input
                                  type="text"
                                  disabled
                                  placeholder="Student answer text..."
                                  className="ed-field text-caption py-1.5 opacity-80 cursor-not-allowed"
                                />
                              )}

                              {q.type === 'textarea' && (
                                <textarea
                                  disabled
                                  rows={2}
                                  placeholder="Student paragraph response..."
                                  className="ed-field text-caption py-1.5 opacity-80 cursor-not-allowed resize-none"
                                />
                              )}

                              {q.type === 'radio' && (
                                <div className="space-y-1.5 pl-1">
                                  {(q.options || []).map((opt: string, optIdx: number) => (
                                    <label
                                      key={optIdx}
                                      className="flex items-center gap-2 text-caption text-ink"
                                    >
                                      <input
                                        type="radio"
                                        disabled
                                        name={`preview-q-${qIdx}`}
                                        className="text-ink-muted"
                                      />
                                      <span>{opt}</span>
                                    </label>
                                  ))}
                                </div>
                              )}

                              {q.type === 'checkbox' && (
                                <div className="space-y-1.5 pl-1">
                                  {(q.options || []).map((opt: string, optIdx: number) => (
                                    <label
                                      key={optIdx}
                                      className="flex items-center gap-2 text-caption text-ink"
                                    >
                                      <input
                                        type="checkbox"
                                        disabled
                                        className="rounded text-ink-muted"
                                      />
                                      <span>{opt}</span>
                                    </label>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </Card>
                    )}
                </div>

                {/* Right 1 Col: Metadata Sidebar */}
                <div className="space-y-4">
                  <Card className="p-5 space-y-4">
                    <h3 className="text-caption font-semibold text-ink-muted font-display">
                      Event Summary
                    </h3>

                    <div className="space-y-3 text-caption text-ink-muted/80">
                      <div className="flex items-start gap-2.5">
                        <Calendar className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-ink">Starts</div>
                          <div>{new Date(validatedPayload.startDateTime).toLocaleString()}</div>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-ink">Ends</div>
                          <div>{new Date(validatedPayload.endDateTime).toLocaleString()}</div>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-signal-danger shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-signal-danger">Sign-ups close</div>
                          <div>
                            {new Date(validatedPayload.registrationDeadline).toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-ink">Platform / Venue</div>
                          <div>{validatedPayload.venue}</div>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Users className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-ink">Who signs up</div>
                          <div>
                            {validatedPayload.registrationType === 'TEAM'
                              ? `Team Event (${validatedPayload.minimumTeamSize || 2} – ${validatedPayload.maximumTeamSize || 4} members)`
                              : 'Individual Registration'}
                          </div>
                        </div>
                      </div>

                      {validatedPayload.maximumParticipants && (
                        <div className="flex items-start gap-2.5">
                          <Users className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold text-ink">Participant Capacity</div>
                            <div>Max {validatedPayload.maximumParticipants} Participants</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>

                  {/* Event Publication Status Card */}
                  <Card className="p-5 space-y-3 bg-surface-raised border border-hairline">
                    <div>
                      <label className="block text-caption font-semibold text-ink mb-1">
                        Event Status <span className="text-signal-danger">*</span>
                      </label>
                      <p className="text-micro text-ink-muted mb-2">
                        Select the visibility status before saving.
                      </p>
                    </div>
                    <select
                      value={status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as EventStatus;
                        setStatus(nextStatus);
                        if (validatedPayload) {
                          setValidatedPayload({ ...validatedPayload, status: nextStatus });
                        }
                      }}
                      className="ed-select text-caption font-medium"
                    >
                      <option value="" disabled>
                        Select Event Status...
                      </option>
                      <option value="DRAFT">DRAFT (Admins only)</option>
                      <option value="PUBLISHED">PUBLISHED (Open for users)</option>
                      <option value="CLOSED">CLOSED (Registration locked)</option>
                      <option value="COMPLETED">COMPLETED (Finished)</option>
                    </select>

                    <label className="flex items-start gap-3 rounded-xl border border-hairline bg-surface-sunken p-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showOnWebsite}
                        onChange={(e) => {
                          setShowOnWebsite(e.target.checked);
                          if (validatedPayload) setValidatedPayload({ ...validatedPayload, showOnWebsite: e.target.checked });
                        }}
                        className="mt-0.5 h-4 w-4 accent-[rgb(var(--brand))]"
                      />
                      <span>
                        <span className="block text-caption font-semibold text-ink">Show on the public website</span>
                        <span className="block text-micro text-ink-muted">
                          Turn off for internal events. They stay in the portal for members, but the website does not list them.
                        </span>
                      </span>
                    </label>
                  </Card>
                </div>
              </div>
            </div>

            {/* Modal Sticky Footer */}
            <div className="p-4 sm:p-5 border-t border-hairline flex flex-wrap items-center justify-between gap-3 bg-surface-raised backdrop-blur-sm shrink-0">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setShowPreviewModal(false)}
                disabled={isLoading}
              >
                Back to Edit Form
              </Button>

              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleConfirmSubmit}
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
                isLoading={isLoading}
                disabled={isLoading || !status}
                className="ml-auto"
              >
                {initialData?.id ? 'Confirm & Update Event' : 'Confirm & Save Event'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
