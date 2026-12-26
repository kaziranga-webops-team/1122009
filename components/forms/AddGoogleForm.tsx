'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createForm } from '@/lib/forms/client';
import { googleFormLink } from '@/lib/forms/google';
import { DEFAULT_SETTINGS, FORM_LIMITS } from '@/lib/forms/logic';
import { useToast } from '@/components/portal/ui/Toast';
import { FormButton } from '@/components/forms/ui/FormButton';
import { NOT_A_FORM } from '@/components/forms/builder/GoogleFormLink';

/** A form that already exists in Google Forms: a name and its link, open at once. */
export const AddGoogleForm: React.FC = () => {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  const [adding, setAdding] = useState(false);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const link = googleFormLink(text);
    setWrong(!link);
    if (!link) return;
    setAdding(true);
    try {
      const form = await createForm({ title: name.trim(), description: '', status: 'OPEN', fields: [], settings: { ...DEFAULT_SETTINGS, googleForm: link } });
      toast.success('Google Form added', 'Copy its link and share it.');
      router.push(`/admin/forms/${form.id}`);
    } catch (err) {
      toast.error('Could not add the form', (err as Error).message);
      setAdding(false);
    }
  };

  return (
    <section aria-labelledby="add-google" className="space-y-3">
      <div>
        <h2 id="add-google" className="font-display text-[1.0625rem] font-bold text-ink">Add a Google Form</h2>
        <p className="mt-0.5 text-[0.875rem] text-ink-muted">For a form we cannot make here. People who open it go straight to Google Forms.</p>
      </div>
      <form onSubmit={add} noValidate className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
        <input value={name} maxLength={FORM_LIMITS.title} onChange={(e) => setName(e.target.value)} aria-label="Form name" placeholder="Form name" className="ed-field h-11" />
        <input
          value={text}
          onChange={(e) => { setText(e.target.value); setWrong(false); }}
          inputMode="url"
          aria-label="Google Form link"
          aria-invalid={wrong}
          aria-describedby={wrong ? 'add-google-wrong' : undefined}
          placeholder="https://forms.gle/..."
          className="ed-field h-11"
        />
        <FormButton type="submit" size="md" className="h-11" disabled={adding || !name.trim() || !text.trim()}>{adding ? 'Adding…' : 'Add form'}</FormButton>
      </form>
      {wrong && <p id="add-google-wrong" role="alert" className="text-[0.875rem] text-accent">{NOT_A_FORM}</p>}
    </section>
  );
};
