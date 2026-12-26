'use client';

import React, { useId, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { googleFormLink } from '@/lib/forms/google';
import { FormButton, FormButtonLink } from '@/components/forms/ui/FormButton';

const CARD = 'space-y-4 rounded-[16px] border border-hairline bg-surface-raised p-4 sm:p-5';

/**
 * Pointing a form at a Google Form: paste the link, and everyone who opens
 * this form goes there. The form's own questions are kept, so it can be
 * switched back once ours works again.
 */
export const GoogleFormLink: React.FC<{ link: string | null; canSwitchBack: boolean; onChange: (link: string | null) => void }> = ({ link, canSwitchBack, onChange }) => {
  const id = useId();
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(false);
  const [wrong, setWrong] = useState(false);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const next = googleFormLink(text);
    setWrong(!next);
    if (!next) return;
    onChange(next);
    setEditing(false);
    setText('');
  };

  if (link && !editing)
    return (
      <section className={CARD} aria-labelledby={`${id}-title`}>
        <div>
          <h2 id={`${id}-title`} className="font-display text-[1.0625rem] font-bold text-ink">This form opens a Google Form</h2>
          <p className="mt-1 text-[0.875rem] text-ink-muted">Anyone who opens it goes straight there. The answers are in Google Forms, not in the portal.</p>
          <p className="mt-2 truncate text-[0.875rem] text-ink">{link}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <FormButtonLink href={link} external variant="outline" size="md" icon={ExternalLink}>Open Google Form</FormButtonLink>
          <FormButton variant="outline" size="md" onClick={() => setEditing(true)}>Change link</FormButton>
          {canSwitchBack && <FormButton variant="outline" size="md" onClick={() => onChange(null)}>Use our form again</FormButton>}
        </div>
      </section>
    );

  return (
    <section className={CARD} aria-labelledby={`${id}-title`}>
      <div>
        <h2 id={`${id}-title`} className="font-display text-[1.0625rem] font-bold text-ink">{link ? 'Change the Google Form' : 'Use a Google Form instead'}</h2>
        <p className="mt-1 text-[0.875rem] text-ink-muted">
          {link ? 'Paste the new link.' : 'If this form has a problem, paste a Google Form link and people go there instead. Your questions and responses here are kept.'}
        </p>
      </div>
      <form onSubmit={save} noValidate className="flex flex-col gap-2 sm:flex-row">
        <input
          value={text}
          onChange={(e) => { setText(e.target.value); setWrong(false); }}
          inputMode="url"
          aria-label="Google Form link"
          aria-invalid={wrong}
          aria-describedby={wrong ? `${id}-wrong` : undefined}
          placeholder="https://forms.gle/..."
          className="ed-field h-11 min-w-0 flex-1"
        />
        <div className="flex gap-2">
          <FormButton type="submit" size="md" className="h-11" disabled={!text.trim()}>Use this link</FormButton>
          {link && <FormButton variant="outline" size="md" className="h-11" onClick={() => { setEditing(false); setWrong(false); setText(''); }}>Cancel</FormButton>}
        </div>
      </form>
      {wrong && <p id={`${id}-wrong`} role="alert" className="text-[0.875rem] text-accent">{NOT_A_FORM}</p>}
    </section>
  );
};

export const NOT_A_FORM = 'That is not a Google Form link. In Google Forms, press Send or Publish and copy the link it gives you.';
