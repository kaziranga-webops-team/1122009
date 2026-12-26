import { EventItem, EventStatus } from '@/types/portal';
import { eventSchema } from '@/lib/portal/utils/schemas';
import { isValidUrl, normalizeUrl } from '@/lib/portal/utils/urlValidation';
import { googleFormLink } from '@/lib/forms/google';
import { NOT_A_FORM } from '@/components/forms/builder/GoogleFormLink';
import { slugify } from './utils';
import type { EventFormState } from './useEventFormState';
import type { SubmissionsState } from './useSubmissionsState';
import type { CustomQuestionsState } from './useCustomQuestions';
import type { GuestsState } from './useGuestsState';

interface ValidateEventFormArgs {
  form: EventFormState;
  submissions: SubmissionsState;
  questions: CustomQuestionsState;
  guestsState: GuestsState;
  initialData?: Partial<EventItem>;
}

// Checks every field and returns the payload to preview and save. On the first
// problem it puts the message in the form error and returns null.
export function validateEventForm({
  form,
  submissions,
  questions,
  guestsState,
  initialData,
}: ValidateEventFormArgs) {
  const {
    setError,
    nameError,
    slugError,
    orderError,
    category,
    isHead,
    communityOptions,
    communitySlug,
    organisers,
    rounds,
    mainEventId,
    showNewMegaEventInput,
    newMegaEventName,
    maximumParticipants,
    registrationType,
    minimumTeamSize,
    maximumTeamSize,
    displayOrder,
    venueType,
    venue,
    coverImageUrl,
    rulebookUrl,
    name,
    slug,
    description,
    startDateTime,
    endDateTime,
    registrationDeadline,
    status,
    showOnWebsite,
    useGoogleForm,
    googleFormText,
  } = form;
  // Registering on a Google Form: seats are that form's to count. Our own
  // form's entry settings are kept as they were, for when the event comes back.
  const googleForm = useGoogleForm ? googleFormLink(googleFormText) : null;
  const {
    requireSubmission,
    submissionTiming,
    submissionRequirements,
    duringSubmissionInstructions,
    afterSubmissionInstructions,
    submissionDeadline,
  } = submissions;
  const { customQuestions } = questions;
  const { hasGuests, guests } = guestsState;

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

  if (useGoogleForm && !googleForm) {
    setError(googleFormText.trim() ? NOT_A_FORM : 'Paste the Google Form link people register on, or choose our form.');
    return null;
  }

  if (isHead && !communityOptions.some((c) => c.slug === communitySlug)) {
    setError('Choose which of your communities is organising this event.');
    return null;
  }

  try {
    let finalMainEventId = mainEventId;

    if (showNewMegaEventInput && newMegaEventName.trim()) {
      const generatedId = slugify(newMegaEventName);
      finalMainEventId = generatedId;
    }

    const parsedMaxPart = maximumParticipants && !googleForm ? parseInt(maximumParticipants, 10) : null;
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

    if (requireSubmission && !googleForm) {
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

    // A picture on this site (/images/...) is a fine poster too.
    const siteImage = (u: string) => /^\/[^\s/]/.test(u);
    if (coverImageUrl.trim() && !siteImage(coverImageUrl.trim()) && !isValidUrl(coverImageUrl.trim())) {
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
      coverImageUrl: !coverImageUrl.trim()
        ? null
        : siteImage(coverImageUrl.trim())
          ? coverImageUrl.trim()
          : isValidUrl(coverImageUrl.trim())
            ? normalizeUrl(coverImageUrl.trim())
            : null,
      status: (status as EventStatus) || (initialData?.status as EventStatus) || 'DRAFT',
      customQuestions: sanitizedQuestions,
      requireSubmission,
      showOnWebsite,
      submissionTiming,
      submissionInstructions: duringSubmissionInstructions || afterSubmissionInstructions || null,
      duringSubmissionInstructions: duringSubmissionInstructions || null,
      afterSubmissionInstructions: afterSubmissionInstructions || null,
      submissionDeadline: submissionDeadline ? new Date(submissionDeadline).toISOString() : null,
      submissionRequirements: googleForm ? submissionRequirements.filter((r) => r.label.trim()) : submissionRequirements,
      hasGuests,
      guests: normalizedGuests,
    });

    // Rounds with no name are dropped; the rest keep their order.
    const keptRounds = rounds
      .map((r) => ({ ...r, name: r.name.trim(), when: r.when?.trim() || undefined, detail: r.detail?.trim() || undefined }))
      .filter((r) => r.name);
    return { ...validated, googleForm, communitySlug: communitySlug || null, organisers, rounds: keptRounds };
  } catch (err: any) {
    // Zod lists its problems in `issues` (older versions: `errors`); say the
    // first one in plain words, never the raw list.
    const first = err?.issues?.[0] ?? err?.errors?.[0];
    setError(first?.message || 'Something in the form needs another look.');
    return null;
  }
}
