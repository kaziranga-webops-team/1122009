import React from 'react';
import type { UserProfile } from '@/types/portal';
import { COMMUNITIES } from '@/lib/communities/communities';
import { REGIONS } from '@/lib/portal/regions';
import { Shield, Crown, AlertTriangle, UsersRound } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import { Modal } from '@/components/portal/ui/Modal';
import type { RoleChange } from './useRoleChange';

/** Role Manager Modal: picks a person's role (and their communities or region). */
export const RoleModal: React.FC<{ targetUser: UserProfile; change: RoleChange }> = ({ targetUser, change }) => {
  const {
    currentUser,
    setTargetUser,
    selectedRole,
    setSelectedRole,
    selectedCommunities,
    setSelectedCommunities,
    selectedRegion,
    setSelectedRegion,
    isUpdating,
    handleConfirmRoleChange,
  } = change;

  return (
    <Modal
      isOpen={!!targetUser}
      onClose={() => setTargetUser(null)}
      title="Update User Role"
      subtitle={`Assign an access level for ${targetUser.name} (${targetUser.email})`}
    >
      <div className="space-y-4 text-caption sm:text-sm">
        {/* Warning if demoting oneself */}
        {currentUser?.uid === targetUser.uid && (
          <div className="p-3 rounded-xl bg-signal-warn/10 border border-signal-warn/25 text-signal-warn text-caption flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-signal-warn" />
            <span>
              Caution: You are editing your own role. Demoting from Super Admin will immediately
              revoke access to the Super Admin Suite.
            </span>
          </div>
        )}

        <div className="space-y-2.5">
          <label className="block text-caption font-semibold text-ink-muted font-display">
            Select Role:
          </label>

          {/* USER Role Option */}
          <label
            className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${selectedRole === 'USER'
                ? 'border-hairline bg-surface-sunken ring-2 ring-accent/20'
                : 'border-hairline hover:bg-surface-raised'
              }`}
          >
            <input
              type="radio"
              name="roleOption"
              value="USER"
              checked={selectedRole === 'USER'}
              onChange={() => setSelectedRole('USER')}
              className="mt-0.5 text-ink-muted focus:ring-accent/30"
            />
            <div className="space-y-0.5">
              <div className="font-display font-bold text-ink flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-accent" />
                <span>Member</span>
              </div>
              <div className="text-caption text-ink-muted leading-relaxed">
                Standard account. Can browse competitions, submit registrations, and receive
                event updates.
              </div>
            </div>
          </label>

          {/* COMMUNITY_HEAD Role Option */}
          <div
            className={`p-3.5 rounded-xl border transition-all ${selectedRole === 'COMMUNITY_HEAD'
                ? 'border-brand bg-brand-soft ring-2 ring-brand/20'
                : 'border-hairline hover:bg-surface-raised'
              }`}
          >
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="radio"
                name="roleOption"
                value="COMMUNITY_HEAD"
                checked={selectedRole === 'COMMUNITY_HEAD'}
                onChange={() => setSelectedRole('COMMUNITY_HEAD')}
                className="mt-0.5 text-brand focus:ring-brand/30"
              />
              <div className="space-y-0.5">
                <div className="font-display font-bold text-ink flex items-center gap-1.5">
                  <UsersRound className="w-3.5 h-3.5 text-brand" />
                  <span>Community Head</span>
                </div>
                <div className="text-caption text-ink-muted leading-relaxed">
                  Runs the communities chosen below: their page, events, registrations and
                  results. A community can have several heads.
                </div>
              </div>
            </label>
            {selectedRole === 'COMMUNITY_HEAD' && (
              <fieldset className="mt-3 grid grid-cols-1 gap-1.5 pl-7 sm:grid-cols-2">
                <legend className="sr-only">Communities this person leads</legend>
                {COMMUNITIES.map((c) => {
                  const checked = selectedCommunities.includes(c.slug);
                  return (
                    <label key={c.slug} className="flex items-center gap-2 text-caption text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedCommunities((cur) =>
                            checked ? cur.filter((s) => s !== c.slug) : [...cur, c.slug]
                          )
                        }
                        className="text-brand focus:ring-brand/30"
                      />
                      {c.name}
                    </label>
                  );
                })}
              </fieldset>
            )}
          </div>

          {/* RC Role Option */}
          <label
            className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${selectedRole === 'RC'
                ? 'border-brand bg-brand-soft ring-2 ring-brand/20'
                : 'border-hairline hover:bg-surface-raised'
              }`}
          >
            <input
              type="radio"
              name="roleOption"
              value="RC"
              checked={selectedRole === 'RC'}
              onChange={() => setSelectedRole('RC')}
              className="mt-0.5 text-brand focus:ring-brand/30"
            />
            <div className="space-y-0.5">
              <div className="font-display font-bold text-ink flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-brand" />
                <span>Regional Coordinator</span>
              </div>
              <div className="text-caption text-ink-muted leading-relaxed">
                Runs events and edits their own council profile on the website. Cannot change
                other people&apos;s entries, roles, or the rest of the site content.
              </div>
            </div>
          </label>
          {selectedRole === 'RC' && (
            <label className="-mt-1 block rounded-b-xl border border-t-0 border-brand/30 bg-brand-soft px-3.5 pb-3.5 pl-10">
              <span className="block text-caption font-semibold text-ink">Region they coordinate</span>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="ed-select mt-1.5 h-10 w-full rounded-xl border border-hairline bg-surface-raised px-3 text-[0.875rem] text-ink sm:w-64"
              >
                <option value="">Choose a region…</option>
                {REGIONS.filter((r) => r !== 'Other').map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* ADMIN Role Option */}
          <label
            className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${selectedRole === 'ADMIN'
                ? 'border-signal-info bg-signal-info/10 ring-2 ring-signal-info/20'
                : 'border-hairline hover:bg-surface-raised'
              }`}
          >
            <input
              type="radio"
              name="roleOption"
              value="ADMIN"
              checked={selectedRole === 'ADMIN'}
              onChange={() => setSelectedRole('ADMIN')}
              className="mt-0.5 text-signal-info focus:ring-signal-info"
            />
            <div className="space-y-0.5">
              <div className="font-display font-bold text-ink flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-signal-info" />
                <span>Admin</span>
              </div>
              <div className="text-caption text-ink-muted leading-relaxed">
                Event coordinator. Can create and edit competitions, manage registrations, and
                export participant data.
              </div>
            </div>
          </label>

          {/* SUPER_ADMIN Role Option */}
          <label
            className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${selectedRole === 'SUPER_ADMIN'
                ? 'border-accent/40 bg-signal-warn/10 ring-2 ring-accent/40'
                : 'border-hairline hover:bg-surface-raised'
              }`}
          >
            <input
              type="radio"
              name="roleOption"
              value="SUPER_ADMIN"
              checked={selectedRole === 'SUPER_ADMIN'}
              onChange={() => setSelectedRole('SUPER_ADMIN')}
              className="mt-0.5 text-accent focus:ring-accent/40"
            />
            <div className="space-y-0.5">
              <div className="font-display font-bold text-ink flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-accent" />
                <span>Super Admin</span>
              </div>
              <div className="text-caption text-ink-muted leading-relaxed">
                Full system access. Can assign roles, configure tenures, manage site content,
                and inspect security audit logs.
              </div>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-hairline">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTargetUser(null)}
            disabled={isUpdating}
          >
            Cancel
          </Button>
          <Button
            variant={
              selectedRole === 'SUPER_ADMIN'
                ? 'accent'
                : selectedRole === 'ADMIN'
                  ? 'primary'
                  : 'outline'
            }
            size="sm"
            onClick={handleConfirmRoleChange}
            isLoading={isUpdating}
          >
            Update Role
          </Button>
        </div>
      </div>
    </Modal>
  );
};
