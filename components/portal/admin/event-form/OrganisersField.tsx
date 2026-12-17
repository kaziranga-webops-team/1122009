'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { EventOrganiser, OrganiserKind } from '@/types/portal';
import { REGIONS } from '@/lib/portal/regions';
import { COMMUNITIES } from '@/lib/communities/communities';
import { ORGANISER_KINDS, regionName } from '@/lib/portal/organisers';

/**
 * "Also credit": the regions, communities and people who organised this
 * event, shown on its page as "Organised by". Pick what kind, pick or type
 * the name, Add; each credit is a chip with a ×.
 */
export function OrganisersField({ value, onChange }: { value: EventOrganiser[]; onChange: (v: EventOrganiser[]) => void }) {
  const [kind, setKind] = useState<OrganiserKind>('REGION');
  const [name, setName] = useState('');

  const add = () => {
    const n = name.trim();
    if (!n) return;
    if (value.some((o) => o.kind === kind && o.name.toLowerCase() === n.toLowerCase())) return setName('');
    onChange([...value, { kind, name: n }]);
    setName('');
  };

  const shown = (o: EventOrganiser) => (o.kind === 'REGION' ? regionName(o.name) : o.name);

  return (
    <div>
      <label htmlFor="ev-credit-name" className="mb-1 block text-caption font-bold text-ink">
        Also credit
      </label>
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Kind of organiser"
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as OrganiserKind);
            setName('');
          }}
          className="ed-select w-auto"
        >
          {ORGANISER_KINDS.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>
        {kind === 'PERSON' ? (
          <input
            id="ev-credit-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
            }}
            placeholder="Their name"
            className="ed-field min-w-0 flex-1"
          />
        ) : (
          <select id="ev-credit-name" value={name} onChange={(e) => setName(e.target.value)} className="ed-select min-w-0 flex-1">
            <option value="">{kind === 'REGION' ? 'Pick a region' : 'Pick a community'}</option>
            {kind === 'REGION'
              ? REGIONS.filter((r) => r !== 'Other').map((r) => (
                  <option key={r} value={r}>
                    {regionName(r)}
                  </option>
                ))
              : COMMUNITIES.map((c) => (
                  <option key={c.slug} value={c.name}>
                    {c.name}
                  </option>
                ))}
          </select>
        )}
        <button
          type="button"
          onClick={add}
          disabled={!name.trim()}
          className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-hairline bg-surface-raised px-3.5 text-[0.875rem] font-semibold text-ink hover:bg-surface-sunken disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden /> Add
        </button>
      </div>
      <p className="mt-1 text-caption text-ink-muted">Regions, communities or people who ran it. Shown as &ldquo;Organised by&rdquo; on the event&rsquo;s page.</p>
      {value.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {value.map((o, i) => (
            <li key={`${o.kind}-${o.name}`} className="inline-flex items-center gap-1 rounded-full bg-surface-sunken py-1 pl-3 pr-1 text-[0.8125rem] text-ink">
              <span className="text-ink-muted">{ORGANISER_KINDS.find((k) => k.id === o.kind)?.label}:</span> {shown(o)}
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                aria-label={`Remove ${shown(o)}`}
                className="grid h-6 w-6 place-items-center rounded-full hover:bg-ink/10"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
