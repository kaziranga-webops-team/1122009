import React from 'react';

/** One fact in the masthead: a small signwriter label over the value. */
export function Fact({ icon: Icon, label, children }: { icon: React.ElementType; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-caption text-ink-faint">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-1 text-[0.95rem] font-semibold leading-snug text-ink break-words">{children}</dd>
    </div>
  );
}
