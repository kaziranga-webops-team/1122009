'use client';

import { useState } from 'react';
import type { UserProfile, UserRole } from '@/types/portal';
import { useAuth } from '@/context/AuthContext';
import { auth, db, isMockMode } from '@/lib/core/firebase';
import { doc, updateDoc, setDoc } from 'firebase/firestore';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { formatRoleName } from '@/lib/portal/utils/roleFormatter';
import { toRegion } from '@/lib/portal/regions';
import { useToast } from '@/components/portal/ui/Toast';
import { sameSet } from './utils';

/**
 * The change-role dialog's state: who is being changed, the role, communities
 * and region picked for them, and the save that applies it.
 */
export function useRoleChange(onRoleUpdated?: () => void) {
  const { user: currentUser, refreshUser } = useAuth();
  const toast = useToast();
  const [targetUser, setTargetUser] = useState<UserProfile | null>(null);
  const [selectedRole, setSelectedRole] = useState<UserRole>('USER');
  const [selectedCommunities, setSelectedCommunities] = useState<string[]>([]);
  const [selectedRegion, setSelectedRegion] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleOpenModal = (user: UserProfile) => {
    setTargetUser(user);
    setSelectedRole(user.role);
    setSelectedCommunities(user.communitySlugs ?? []);
    // An RC's region: the one already set, else the region on their profile.
    const own = toRegion(user.region);
    setSelectedRegion(user.rcRegion || (own && own !== 'Other' ? own : ''));
    setSuccessMsg(null);
  };

  const handleConfirmRoleChange = async () => {
    if (!targetUser || !currentUser) return;

    // A community head leads at least one community; other roles lead none.
    const communitySlugs = selectedRole === 'COMMUNITY_HEAD' ? selectedCommunities : [];
    if (selectedRole === 'COMMUNITY_HEAD' && communitySlugs.length === 0) {
      toast.error('Choose a community', 'Pick at least one community this person will lead.');
      return;
    }

    // A regional coordinator coordinates one region.
    const rcRegion = selectedRole === 'RC' ? selectedRegion : '';
    if (selectedRole === 'RC' && !rcRegion) {
      toast.error('Choose a region', 'Pick the region this person will coordinate.');
      return;
    }

    if (
      selectedRole === targetUser.role &&
      sameSet(communitySlugs, targetUser.communitySlugs ?? []) &&
      (targetUser.rcRegion || '') === rcRegion
    ) {
      setTargetUser(null);
      return;
    }

    setIsUpdating(true);

    try {
      const oldRole = targetUser.role;

      if (isMockMode) {
        mockStore.updateUserRole(targetUser.uid, selectedRole, currentUser);
      } else {
        const token = await auth?.currentUser?.getIdToken();
        let serverSuccess = false;

        if (token) {
          try {
            const response = await fetch('/api/super-admin/users/role', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                targetUserId: targetUser.uid,
                newRole: selectedRole,
                communitySlugs,
                rcRegion,
                actorUserId: currentUser.uid,
                actorEmail: currentUser.email,
              }),
            });

            const result = await response.json().catch(() => null);
            if (response.ok && result?.success) {
              serverSuccess = true;
            }
          } catch (apiErr) {
            console.warn(
              '[RoleManager] Server API role update failed, falling back to Client SDK:',
              apiErr,
            );
          }
        }

        // Client SDK Fallback
        if (!serverSuccess) {
          const timestamp = new Date().toISOString();
          const userDocRef = doc(db, 'users', targetUser.uid);
          await updateDoc(userDocRef, {
            role: selectedRole,
            communitySlugs,
            rcRegion: rcRegion || null,
            updatedAt: timestamp,
          });

          // Create notification doc directly
          const notifId = 'notif_' + Date.now();
          const notifDocRef = doc(db, 'notifications', notifId);
          await setDoc(notifDocRef, {
            id: notifId,
            userId: targetUser.uid,
            title: 'Role Updated',
            message: `Your account role has been updated from ${formatRoleName(oldRole)} to ${formatRoleName(selectedRole)} by Kaziranga House Management.`,
            type: 'ROLE_CHANGE',
            read: false,
            createdAt: timestamp,
          });

          // Record audit log
          const auditId = 'log_' + Date.now();
          const auditRef = doc(db, 'auditLogs', auditId);
          await setDoc(auditRef, {
            id: auditId,
            actorUserId: currentUser.uid,
            actorEmail: currentUser.email,
            action: 'USER_ROLE_CHANGED',
            target: `${targetUser.email} (${oldRole} -> ${selectedRole})`,
            timestamp,
            metadata: {
              targetUid: targetUser.uid,
              targetEmail: targetUser.email,
              oldRole,
              newRole: selectedRole,
            },
          });
        }
      }

      setSuccessMsg(
        `Successfully updated role for ${targetUser.name} (${targetUser.email}) to ${selectedRole}.`,
      );
      setTargetUser(null);
      if (onRoleUpdated) onRoleUpdated();
      if (currentUser.uid === targetUser.uid) {
        await refreshUser();
      }
    } catch (err: any) {
      console.error('Role update error:', err);
      toast.error('Could not update role', err.message || 'An unexpected error occurred.');
    } finally {
      setIsUpdating(false);
    }
  };

  return {
    currentUser,
    targetUser,
    setTargetUser,
    selectedRole,
    setSelectedRole,
    selectedCommunities,
    setSelectedCommunities,
    selectedRegion,
    setSelectedRegion,
    isUpdating,
    successMsg,
    setSuccessMsg,
    handleOpenModal,
    handleConfirmRoleChange,
  };
}

export type RoleChange = ReturnType<typeof useRoleChange>;
