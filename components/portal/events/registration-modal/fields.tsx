import type { ReactNode } from 'react';

/** A question's name over its field. The star marks the ones that must be answered. */
export function FieldLabel({ htmlFor, required, children }: { htmlFor?: string; required?: boolean; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-[0.9375rem] font-semibold leading-snug text-ink">
      {children}
      <Star when={required} />
    </label>
  );
}

function Star({ when }: { when?: boolean }) {
  return when ? (
    <span className="text-signal-danger" aria-hidden>
      {' '}
      *
    </span>
  ) : null;
}

/** A question answered by picking: the name reads out before its choices. */
export function ChoiceGroup({ legend, required, className, children }: { legend: ReactNode; required?: boolean; className?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-[0.9375rem] font-semibold leading-snug text-ink">
        {legend}
        <Star when={required} />
      </legend>
      <div className={className}>{children}</div>
    </fieldset>
  );
}

const CHOICE =
  'flex min-h-11 cursor-pointer items-center rounded-[10px] border-[1.5px] border-ink/25 text-[0.9375rem] text-ink transition-colors hover:border-ink/50 ' +
  'has-[:checked]:border-brand has-[:checked]:bg-brand/10 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand';

/** One answer as a full row with its tick, easy to hit with a thumb. */
export function ChoiceRow({ type, name, required, checked, onChange, children }: { type: 'radio' | 'checkbox'; name?: string; required?: boolean; checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) {
  return (
    <label className={`${CHOICE} gap-3 px-3.5 py-2.5`}>
      <input type={type} name={name} required={required} checked={checked} onChange={(e) => onChange(e.target.checked)} className="ed-tick" />
      <span className="min-w-0">{children}</span>
    </label>
  );
}

/** One of a few short answers, side by side; the picked one fills in. */
export function ChoiceTile({ name, required, checked, onPick, children }: { name: string; required?: boolean; checked: boolean; onPick: () => void; children: ReactNode }) {
  return (
    <label className={`${CHOICE} relative justify-center px-2 text-center font-medium has-[:checked]:font-semibold`}>
      <input type="radio" name={name} required={required} checked={checked} onChange={onPick} className="absolute inset-0 cursor-pointer opacity-0" />
      {children}
    </label>
  );
}
