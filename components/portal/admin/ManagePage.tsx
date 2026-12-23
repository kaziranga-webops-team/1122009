'use client';

import { useAuth } from '@/context/AuthContext';
import { ManageBoard } from '@/components/portal/layout/ManageBoard';
import { manageBoard } from '@/components/portal/layout/navConfig';
import { JaaliLattice } from '@/components/portal/patterns/Tiles';

/**
 * The Manage page: every screen this role runs, as tiles, so admins, super
 * admins and community heads reach any of them in one tap. The header sits
 * on the house's jaali, like the rest of the portal's headers.
 */
export function ManagePage() {
  const { user } = useAuth();
  const groups = manageBoard(user?.role);

  return (
    <div className="space-y-8 pb-12">
      <header className="relative isolate overflow-hidden rounded-[20px] border border-hairline bg-surface-raised px-5 py-6 sm:px-7">
        <JaaliLattice fade="left" className="-z-10" />
        <h1 className="font-display text-title-lg font-extrabold text-ink">Manage</h1>
        <p className="mt-1 max-w-xl text-body text-ink-muted">Every screen you run, in one place.</p>
      </header>
      <ManageBoard groups={groups} />
    </div>
  );
}
