import { z } from 'zod';
import { isValidUrl } from '@/lib/portal/utils/urlValidation';
import { isIITMEmail } from '@/lib/portal/utils/emailValidation';

export const userProfileSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^(\+\d{1,3}[- ]?)?\d{10}$/, {
      message: 'Please enter a valid 10-digit phone number (e.g. 9876543210 or +919876543210)',
    }),
  region: z.string().min(1, 'Region is required'),
  level: z.string().min(1, 'Academic Level is required'),
  programme: z.string().min(1, 'Programme is required'),
});

export const eventSchema = z.object({
  name: z.string().min(3, 'Event title must be at least 3 characters').max(120),
  mainEventId: z.string().min(1, 'Parent Event is required'),
  slug: z.string().min(2, 'Slug is required').max(120).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with dashes'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  customQuestions: z.array(
    z.object({
      id: z.string(),
      question: z.string().min(1, 'Question text is required'),
      type: z.enum(['text', 'textarea', 'radio', 'checkbox']),
      required: z.boolean(),
      options: z.array(z.string()).optional(),
    })
  ).optional().default([]),
  category: z.union([z.string(), z.array(z.string())]),
  displayOrder: z.number().int().optional(),
  startDateTime: z.string().refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid start date/time' }),
  endDateTime: z.string().refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid end date/time' }),
  registrationDeadline: z.string().refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid registration deadline' }),
  venue: z.string().trim().min(2, 'Venue is required'),
  venueType: z.enum(['LINK', 'TEXT']).optional().default('LINK'),
  registrationType: z.enum(['INDIVIDUAL', 'TEAM']),
  maximumParticipants: z.number().nullable().optional(),
  minimumTeamSize: z.number().nullable().optional(),
  maximumTeamSize: z.number().nullable().optional(),
  rulebookUrl: z
    .string()
    .trim()
    .refine((val) => !val || isValidUrl(val), { message: 'Rulebook must be a valid web link (e.g. https://drive.google.com/...)' })
    .nullable()
    .or(z.literal(''))
    .optional(),
  coverImageUrl: z
    .string()
    .trim()
    .refine((val) => !val || isValidUrl(val), { message: 'Cover image must be a valid web link' })
    .nullable()
    .or(z.literal(''))
    .optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED', 'COMPLETED']),
  requireSubmission: z.boolean().optional().default(false),
  // Off for internal events: they stay in the portal and never reach the public site.
  showOnWebsite: z.boolean().optional().default(true),
  submissionTiming: z.union([z.enum(['DURING_REGISTRATION', 'AFTER_REGISTRATION']), z.array(z.enum(['DURING_REGISTRATION', 'AFTER_REGISTRATION']))]).optional().default([]),
  submissionType: z.enum(['LINK', 'TEXT']).optional().default('LINK'),
  submissionInstructions: z.string().nullable().or(z.literal('')).optional(),
  duringSubmissionInstructions: z.string().nullable().or(z.literal('')).optional(),
  afterSubmissionInstructions: z.string().nullable().or(z.literal('')).optional(),
  submissionDeadline: z.string().nullable().or(z.literal('')).optional(),
  submissionContent: z.string().optional(),
  submissionRequirements: z.array(
    z.object({
      id: z.string(),
      label: z.string().min(1, 'Label is required'),
      type: z.enum(['LINK', 'TEXT']),
      timing: z.enum(['DURING_REGISTRATION', 'AFTER_REGISTRATION']).optional(),
      deadline: z.string().nullable().or(z.literal('')).optional(),
      required: z.boolean().optional().default(true),
    })
  ).optional(),
  hasGuests: z.boolean().optional().default(false),
  guests: z.array(
    z.object({
      id: z.string(),
      name: z.string().min(1, 'Guest name is required'),
      designation: z.string().min(1, 'Guest designation is required'),
      about: z.string().min(1, 'About section is required').max(250, 'About cannot exceed 250 characters'),
      socialLinks: z
        .string()
        .trim()
        .refine((val) => !val || isValidUrl(val), { message: 'Guest social link must be a valid web link' })
        .optional()
        .default(''),
      photoUrl: z
        .string()
        .trim()
        .refine((val) => !val || isValidUrl(val), { message: 'Guest photo link must be a valid web link' })
        .optional()
        .default(''),
    })
  ).optional().default([]),
});

export const registrationSchema = z.object({
  eventId: z.string().min(1, 'Event ID is required'),
  phone: z
    .string()
    .trim()
    .regex(/^(\+\d{1,3}[- ]?)?\d{10}$/, { message: 'A valid 10-digit phone number is required for registration' }),
  region: z.string().min(1, 'Region is required'),
  level: z.string().min(1, 'Level is required'),
  programme: z.string().min(1, 'Programme is required'),
  submissionContent: z.string().optional(),
  submissionAnswers: z.record(z.string(), z.string()).optional(),
  // Team fields
  teamId: z.string().optional(),
  teamName: z.string().min(2, 'Team name must be at least 2 characters').max(50, 'Team name cannot exceed 50 characters').optional(),
  teamRole: z.enum(['INITIATOR', 'MEMBER']).optional(),
  teamInvitationId: z.string().optional(),
  teammateEmails: z.array(z.string().email()).optional(),
});

export const allowedUserEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Invalid email address')
  .refine((val) => isIITMEmail(val), {
    message: 'Must be an official IITM study email (@ds, @es, @mg, @ae… .study.iitm.ac.in)',
  });
