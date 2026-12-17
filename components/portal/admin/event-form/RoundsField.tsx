'use client';

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { EventRound } from '@/types/portal';

const newRound = (): EventRound => ({ id: `r_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: '' });

/**
 * "Rounds": how the event runs, in order. Each round has a name, when it
 * happens (free text: "Sat 10 am", "Week 2") and what happens in it. They
 * show on the event's page under "About the event", numbered.
 */
export function RoundsField({ value, onChange }: { value: EventRound[]; onChange: (v: EventRound[]) => void }) {
  const set = (i: number, patch: Partial<EventRound>) => onChange(value.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const move = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3 border-t border-hairline pt-4">
      <div>
        <h4 className="text-caption font-bold text-ink">Rounds</h4>
        <p className="text-caption text-ink-muted">Optional. How the event runs, in order; shown numbered on its page under About.</p>
      </div>

      {value.length > 0 && (
        <ol className="space-y-3">
          {value.map((r, i) => (
            <li key={r.id} className="rounded-xl border border-hairline bg-surface-raised p-3">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#c8102e] text-[0.8rem] font-bold text-white" aria-hidden>
                  {i + 1}
                </span>
                <input
                  aria-label={`Round ${i + 1} name`}
                  value={r.name}
                  onChange={(e) => set(i, { name: e.target.value })}
                  placeholder={i === 0 ? 'e.g. Prelims' : 'e.g. Finals'}
                  className="ed-field min-w-0 flex-1"
                />
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move round ${i + 1} up`} className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:bg-surface-sunken disabled:opacity-30">
                  <ArrowUp className="h-4 w-4" aria-hidden />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`Move round ${i + 1} down`} className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:bg-surface-sunken disabled:opacity-30">
                  <ArrowDown className="h-4 w-4" aria-hidden />
                </button>
                <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove round ${i + 1}`} className="grid h-9 w-9 place-items-center rounded-lg text-signal-danger hover:bg-signal-danger/10">
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-[12rem_minmax(0,1fr)] sm:pl-9">
                <input
                  aria-label={`When round ${i + 1} happens`}
                  value={r.when ?? ''}
                  onChange={(e) => set(i, { when: e.target.value })}
                  placeholder="When (e.g. Sat, 10 am)"
                  className="ed-field"
                />
                <textarea
                  aria-label={`What happens in round ${i + 1}`}
                  value={r.detail ?? ''}
                  onChange={(e) => set(i, { detail: e.target.value })}
                  placeholder="What happens in this round"
                  rows={2}
                  className="ed-field"
                />
              </div>
            </li>
          ))}
        </ol>
      )}

      <button
        type="button"
        onClick={() => onChange([...value, newRound()])}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-dashed border-hairline-strong px-3.5 text-[0.875rem] font-semibold text-ink hover:bg-surface-sunken"
      >
        <Plus className="h-4 w-4" aria-hidden /> Add a round
      </button>
    </div>
  );
}
