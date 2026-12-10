'use client';

import React, { useState } from 'react';
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { UserPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { isMockMode, db } from '@/lib/firebase';
import { Button } from '@/components/portal/ui/Button';
import { Modal } from '@/components/portal/ui/Modal';
import { useToast } from '@/components/portal/ui/Toast';
import { isIITMEmail } from '@/lib/portal/utils/emailValidation';

const MAX = 100;

/** Splits pasted text into clean, unique IITM study addresses, and the bits that are not valid IITM emails. */
function readEmails(text: string) {
  const parts = text.split(/[\s,;]+/).map((p) => p.trim().toLowerCase()).filter(Boolean);
  const good = Array.from(new Set(parts.filter((p) => isIITMEmail(p))));
  const bad = parts.filter((p) => !isIITMEmail(p));
  return { good, bad };
}

/**
 * Add members: one email or many pasted at once. Each goes on the access
 * list (allowedUsers), so they can sign in straight away; any access request
 * it answers is marked approved, and each addition is in the activity log.
 * Everyone joins as a member; roles are given from Members & roles once the
 * person has signed in (their profile exists only from then).
 */
export function AddMemberButton({ onAdded, variant = 'primary' }: { onAdded?: () => void; variant?: 'primary' | 'secondary' }) {
  const { user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const { good, bad } = readEmails(text);

  const close = () => {
    if (busy) return;
    setOpen(false);
    setText('');
  };

  const add = async () => {
    if (!user || !good.length || bad.length) return;
    if (good.length > MAX) {
      toast.error('Too many at once', `Add up to ${MAX} at a time, or upload a spreadsheet on the Access list.`);
      return;
    }
    if (isMockMode) {
      toast.error('Not available in demo mode');
      return;
    }
    setBusy(true);
    let added = 0;
    const already: string[] = [];
    try {
      for (const email of good) {
        const ref = doc(db, 'allowedUsers', email);
        if ((await getDoc(ref)).exists()) {
          already.push(email);
          continue;
        }
        const now = new Date().toISOString();
        await setDoc(ref, { email, importBatchId: 'manual', importedAt: now, addedBy: user.uid });
        const pending = await getDocs(query(collection(db, 'accessRequests'), where('email', '==', email), where('status', '==', 'PENDING')));
        await Promise.all(pending.docs.map((d) => updateDoc(d.ref, { status: 'APPROVED', read: true })));
        const auditRef = doc(db, 'auditLogs', `log_${Date.now()}_${added}`);
        await setDoc(auditRef, {
          id: auditRef.id,
          actorUserId: user.uid,
          actorEmail: user.email,
          action: 'ALLOWED_USER_ADDED',
          target: email,
          timestamp: now,
          metadata: { approvedRequests: pending.size },
        });
        added++;
      }
      if (added) {
        toast.success(added === 1 ? 'Member added' : `${added} members added`, already.length ? `${already.length} already on the list.` : 'They can sign in now.');
      } else {
        toast.error('Nobody new', already.length === 1 ? `${already[0]} can already sign in.` : 'Everyone you entered can already sign in.');
      }
      setOpen(false);
      setText('');
      if (added) onAdded?.();
    } catch (err) {
      console.error('Add members failed:', err);
      toast.error('Not all were added', added ? `${added} added before it stopped. Try the rest again.` : 'Nothing was added. Try again.');
      if (added) onAdded?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant={variant} leftIcon={<UserPlus className="h-4 w-4" aria-hidden />} onClick={() => setOpen(true)}>
        Add member
      </Button>
      <Modal
        isOpen={open}
        onClose={close}
        title="Add members"
        subtitle="They can sign in to the portal straight away."
        maxWidth="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={close} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void add()} isLoading={busy} disabled={!good.length || bad.length > 0}>
              {good.length > 1 ? `Add ${good.length} members` : 'Add member'}
            </Button>
          </div>
        }
      >
        <label className="block">
          <span className="mb-1 block text-caption font-semibold text-ink">Email addresses</span>
          <textarea
            className="ed-field min-h-[7rem] resize-y font-mono text-[0.9rem]"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="24f1000123@ds.study.iitm.ac.in"
            autoFocus
          />
        </label>
        <p className="mt-2 text-caption text-ink-muted">
          One, or several separated by commas or new lines. Everyone joins as a member; give a role from Members &amp; roles after they first sign in.
        </p>
        {bad.length > 0 && (
          <p className="mt-2 text-caption text-signal-danger">
            Must be an IITM study email (@ds, @es, @mg, @ae… .study.iitm.ac.in): {bad.slice(0, 3).join(', ')}
            {bad.length > 3 ? ` and ${bad.length - 3} more` : ''}
          </p>
        )}
      </Modal>
    </>
  );
}
