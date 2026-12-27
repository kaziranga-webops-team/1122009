'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Browser-side calls to the portal's own API (/api/portal/*). Each request
// carries a fresh ID token and any "view as" headers, like the content API.
// ─────────────────────────────────────────────────────────────────────────────
import { accessToken } from '@/lib/supabase/browser';
import { viewAsHeaders } from '@/lib/portal/viewAs';
import type { Notice } from '@/lib/portal/notices';
import type { AnnouncementAudience } from '@/lib/portal/announcements';

export class PortalApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, method: string, body?: unknown): Promise<T> {
  const token = await accessToken();
  if (!token) throw new PortalApiError(401, 'You are signed out. Sign in again to continue.');
  const res = await fetch(path, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...viewAsHeaders() },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new PortalApiError(res.status, (data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}

/**
 * Ask the server to send a notice. Best effort: the change it describes is
 * already saved, so a failure is logged rather than shown as a failed action.
 */
export async function sendNotice(notice: Notice): Promise<void> {
  try {
    await request('/api/portal/notices', 'POST', notice);
  } catch (err) {
    console.warn(`[notice] ${notice.kind} not sent:`, err);
  }
}

/** Deletes an event for good with everything tied to it (super admins). */
export const deleteEvent = (id: string) =>
  request<{ registrations: number }>(`/api/portal/events?id=${encodeURIComponent(id)}`, 'DELETE');

export interface AnnouncementInput {
  title: string;
  body: string;
  linkUrl?: string;
  audience: AnnouncementAudience;
  region?: string | null;
  communitySlug?: string | null;
  pinned?: boolean;
}

export const postAnnouncement = (input: AnnouncementInput) =>
  request<{ id: string }>('/api/portal/announcements', 'POST', input);

export const setAnnouncementPinned = (id: string, pinned: boolean) =>
  request<{ ok: true }>('/api/portal/announcements', 'PATCH', { id, pinned });

export const removeAnnouncement = (id: string) =>
  request<{ ok: true }>(`/api/portal/announcements?id=${encodeURIComponent(id)}`, 'DELETE');

export interface CommunityPageInput {
  slug: string;
  focus: string;
  line: string;
  instagramUrl: string;
  headName: string;
  headPhoto: string;
  headAbout: string;
  headLink: string;
}

export const saveCommunityPage = (input: CommunityPageInput) =>
  request<{ ok: true }>('/api/portal/communities', 'PUT', input);

// ─── The WhatsApp community link (house admins) ───
export const loadWhatsappCommunity = () => request<{ url: string }>('/api/portal/whatsapp-community', 'GET');

export const saveWhatsappCommunity = (url: string) => request<{ url: string }>('/api/portal/whatsapp-community', 'PUT', { url });

// ─── The announcement bar (super admins) ───
export const loadAnnouncementBar = () =>
  request<import('@/lib/content/announcementBar').BarConfig & { saved: boolean }>('/api/site-announcements?all=1', 'GET');

export const saveAnnouncementBar = (config: import('@/lib/content/announcementBar').BarConfig) =>
  request<import('@/lib/content/announcementBar').BarConfig>('/api/site-announcements', 'PUT', config);
