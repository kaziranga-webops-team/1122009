'use client';

import Link from 'next/link';
import { notFound, useParams, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ContentManager } from '@/components/portal/admin/content-manager/ContentManager';
import { ContentSectionPicker } from '@/components/portal/admin/ContentTabs';
import { NavTabs } from '@/components/portal/layout/NavTabs';
import { hubFor } from '@/components/portal/layout/navConfig';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { CONTENT_RESOURCES, writableResources, type ContentResource } from '@/lib/portal/permissions';
import { RESOURCE_LABELS } from '@/lib/portal/contentSchema';

export default function ContentResourcePage() {
  const params = useParams<{ resource: string }>();
  const pathname = usePathname() ?? '';
  const { user } = useAuth();
  // The super admin edits the site from two places, Website and Study zone,
  // each with its parts as tabs; other roles pick a part from one dropdown.
  const hub = hubFor(user?.role, pathname);

  const resource = params?.resource as ContentResource | undefined;
  if (!resource || !(CONTENT_RESOURCES as readonly string[]).includes(resource)) notFound();

  const labels = RESOURCE_LABELS[resource];
  const canOpen = writableResources(user?.role).includes(resource);

  return (
    <div data-sheet-page className="space-y-4">
      {/* The super admin's place works like a spreadsheet on a laptop: the
          tables as tabs on top, then the toolbar and the sheet; no big title. */}
      {hub && <h1 className="sr-only hidden lg:block">{hub.label}</h1>}
      {hub && <NavTabs id={hub.id} tabs={hub.tabs} />}
      <div className={`flex flex-wrap items-center gap-x-5 gap-y-3 ${hub ? 'lg:hidden' : ''}`}>
        <h1 className="font-display text-display-sm font-semibold tracking-tight text-ink">{hub?.label ?? 'Website'}</h1>
        {!hub && <ContentSectionPicker />}
        {resource === 'events' && (
          <Link href="/admin/events" className="text-caption font-medium text-ink-muted underline underline-offset-4 hover:text-ink">
            {hub ? 'Events with registration are in Events' : 'Events with registration are in Organise → Events'}
          </Link>
        )}
      </div>
      <h2 className="sr-only">{labels.title}</h2>
      {canOpen ? (
        <ContentManager resource={resource} />
      ) : (
        <EmptyState
          title="Not available to your role"
          description={`${labels.title} is managed by the house admins. If you need a change here, ask one of them.`}
        />
      )}
    </div>
  );
}
