'use client';

import { LogOut, Mail } from 'lucide-react';
import type { UserProfile } from '@/types/portal';
import { Button } from '@/components/portal/ui/Button';
import { when } from './utils';

interface AccountSectionProps {
  user: UserProfile;
  onSignOut: () => void;
}

/** Account: email, when you joined, how you sign in, and the sign-out button. */
export function AccountSection({ user, onSignOut }: AccountSectionProps) {
  return (
    <section aria-labelledby="account" className="rounded-[22px] border border-hairline bg-surface-raised p-5 shadow-e-1 sm:p-6">
      <h2 id="account" className="text-[1.0625rem] font-semibold text-ink">
        Account
      </h2>
      <dl className="mt-3 space-y-3 text-[0.9375rem]">
        <div className="flex items-center gap-3">
          <Mail className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
          <dd className="min-w-0 flex-1 truncate text-ink">{user.email}</dd>
        </div>
        {user.createdAt && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-muted">Member since</dt>
            <dd className="text-ink">{when(user.createdAt)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Signed in with</dt>
          <dd className="text-ink">Google</dd>
        </div>
      </dl>
      <Button
        variant="secondary"
        fullWidth
        className="mt-5 text-signal-danger"
        leftIcon={<LogOut className="h-4 w-4" />}
        onClick={onSignOut}
      >
        Sign out
      </Button>
    </section>
  );
}
