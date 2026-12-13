'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Card } from '@/components/portal/ui/Card';
import { Button } from '@/components/portal/ui/Button';
import { useToast } from '@/components/portal/ui/Toast';
import { loadAnnouncementBar, saveAnnouncementBar } from '@/lib/portal/portalApi';
import { BAR_CHANGED, BAR_LIMITS, BAR_PLACES, BAR_THEMES, type BarConfig, type BarItem } from '@/lib/content/announcementBar';
import { cn } from '@/lib/core/utils';
import AnnouncementBar from '@/components/kz/announcement/AnnouncementBar';

/**
 * A plain on/off switch, with its state in words beside it. The knob is
 * pinned to the track's left edge and slides by exactly the track's spare
 * width (48 - 20 - 2×4 = 20 px), so it never sits outside the track.
 */
export function Switch({ on, busy, onChange, label, text }: { on: boolean; busy?: boolean; onChange: (on: boolean) => void; label: string; text: [string, string] }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={busy}
      onClick={() => onChange(!on)}
      className="inline-flex min-h-10 shrink-0 items-center gap-2.5 rounded-lg px-1 text-[0.875rem] font-semibold text-ink disabled:cursor-wait disabled:opacity-60"
    >
      <span className={cn('relative block h-7 w-12 shrink-0 rounded-full transition-colors duration-200', on ? 'bg-brand' : 'bg-hairline-strong')}>
        <span
          aria-hidden
          className={cn('absolute left-1 top-1 block h-5 w-5 rounded-full bg-white shadow-e-1 transition-transform duration-200', on ? 'translate-x-5' : 'translate-x-0')}
        />
      </span>
      <span className={on ? 'text-ink' : 'text-ink-muted'}>{on ? text[0] : text[1]}</span>
    </button>
  );
}

const blank = (): BarItem => ({
  id: `a-${Date.now().toString(36)}`,
  title: '',
  message: '',
  linkUrl: '',
  linkLabel: '',
  theme: 'house',
  until: '',
  places: { website: true, portal: true, events: true },
  active: true,
});

const label = 'block text-caption font-semibold text-ink mb-1';
const plain = (c: BarConfig): BarConfig => ({ enabled: c.enabled, items: c.items });

/**
 * The announcement bar's controls, for super admins (Announcements → Website
 * bar). The On/Off at the top and each announcement's Showing/Hidden apply at
 * once: they save straight away, from what was last saved, so a half-typed
 * edit is never published by flipping a switch. Words, links, looks, dates
 * and places wait for "Save changes". The preview is what visitors see.
 */
export function AnnouncementBarEditor() {
  const toast = useToast();
  const [config, setConfig] = useState<BarConfig | null>(null); // the draft on screen
  const [saved, setSaved] = useState<BarConfig | null>(null); // what visitors see
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [savedOnce, setSavedOnce] = useState(true);

  useEffect(() => {
    loadAnnouncementBar()
      .then(({ saved: wasSaved, ...c }) => {
        setConfig(plain(c));
        setSaved(plain(c));
        setSavedOnce(wasSaved);
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  const dirty = config !== null && saved !== null && JSON.stringify(config) !== JSON.stringify(saved);
  const preview = useMemo(() => (config?.enabled ? config.items.filter((i) => i.active && i.title.trim()) : []), [config]);

  const setItem = (id: string, patch: Partial<BarItem>) =>
    setConfig((c) => (c ? { ...c, items: c.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) } : c));

  /** Writes a config, then tells the bars on this page to look again. */
  const write = async (next: BarConfig) => {
    const result = plain(await saveAnnouncementBar(next));
    setSaved(result);
    setSavedOnce(true);
    window.dispatchEvent(new Event(BAR_CHANGED));
    return result;
  };

  /** A switch: applied to what was last saved, published now, and mirrored in the draft. */
  const flip = async (change: (c: BarConfig) => BarConfig, done: string, detail: string) => {
    if (!config || !saved) return;
    setSwitching(true);
    try {
      await write(change(saved));
      setConfig((c) => (c ? change(c) : c));
      toast.success(done, detail);
    } catch (e) {
      toast.error('Not changed', (e as Error).message);
    } finally {
      setSwitching(false);
    }
  };

  const power = (on: boolean) =>
    flip((c) => ({ ...c, enabled: on }), on ? 'The bar is on' : 'The bar is off', on ? 'Visitors see it within a minute.' : 'It leaves visitors’ screens within a minute.');

  const show = (item: BarItem, on: boolean) => {
    // A new announcement that was never saved has nothing to switch yet.
    if (!saved?.items.some((i) => i.id === item.id)) return setItem(item.id, { active: on });
    const change = (c: BarConfig) => ({ ...c, items: c.items.map((i) => (i.id === item.id ? { ...i, active: on } : i)) });
    return flip(change, on ? 'Announcement showing' : 'Announcement hidden', item.title || 'Visitors see the change within a minute.');
  };

  const save = async () => {
    if (!config) return;
    setSaving(true);
    try {
      const result = await write(config);
      setConfig(result);
      toast.success('Changes saved', 'Visitors see them within a minute.');
    } catch (e) {
      toast.error('Could not save', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card elevation={1} className="p-5 space-y-5">
      {error ? (
        <p className="text-caption text-signal-danger">{error}</p>
      ) : !config || !saved ? (
        <div className="h-24 animate-pulse rounded-lg bg-surface-sunken" />
      ) : (
        <>
          {/* The whole bar, on or off: applies at once. */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-title text-ink">{saved.enabled ? 'The bar is on' : 'The bar is off'}</h2>
              <p className="mt-1 max-w-xl text-[0.9375rem] text-ink-muted">
                {saved.enabled
                  ? 'Visitors see it under the website’s navbar, at the top of the portal and on the Events page.'
                  : 'Nobody sees it. Your announcements are kept for when you turn it back on.'}
              </p>
            </div>
            <Switch on={saved.enabled} busy={switching} onChange={(v) => void power(v)} label="Show the website bar" text={['On', 'Off']} />
          </div>

          {!savedOnce && (
            <p className="rounded-lg bg-surface-sunken px-3 py-2 text-caption text-ink-muted">
              This is what the bar shows now. Saving keeps your own version.
            </p>
          )}

          {/* what visitors see */}
          <div className="overflow-hidden rounded-lg border border-hairline">
            {preview.length ? (
              <AnnouncementBar place="website" preview={preview} />
            ) : (
              <p className="px-4 py-2.5 text-caption text-ink-muted">{config.enabled ? 'No announcement is showing.' : 'The bar is off. Visitors see nothing.'}</p>
            )}
          </div>

          <ul className="space-y-4">
            {config.items.map((item, n) => (
              <li key={item.id} className="rounded-xl border border-hairline p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 truncate text-[0.9375rem] font-semibold text-ink">{item.title.trim() || `Announcement ${n + 1}`}</p>
                  <div className="flex items-center gap-1.5">
                    <Switch
                      on={item.active}
                      busy={switching}
                      label={`Show ${item.title || `announcement ${n + 1}`}`}
                      text={['Showing', 'Hidden']}
                      onChange={(v) => void show(item, v)}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${item.title || `announcement ${n + 1}`}`}
                      title="Remove (then save)"
                      onClick={() => setConfig({ ...config, items: config.items.filter((i) => i.id !== item.id) })}
                      className="text-ink-faint hover:text-signal-danger hover:bg-signal-danger/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className={cn('grid gap-3 sm:grid-cols-2', !item.active && 'opacity-70')}>
                  <label className="sm:col-span-2">
                    <span className={label}>Title</span>
                    <input className="ed-field" maxLength={BAR_LIMITS.title} value={item.title} placeholder="Margazhi 27 is coming" onChange={(e) => setItem(item.id, { title: e.target.value })} />
                  </label>
                  <label className="sm:col-span-2">
                    <span className={label}>Message</span>
                    <input className="ed-field" maxLength={BAR_LIMITS.message} value={item.message} placeholder="One short line" onChange={(e) => setItem(item.id, { message: e.target.value })} />
                  </label>
                  <label>
                    <span className={label}>Link</span>
                    <input className="ed-field" value={item.linkUrl} placeholder="https://… or /events" onChange={(e) => setItem(item.id, { linkUrl: e.target.value })} />
                  </label>
                  <label>
                    <span className={label}>Link words</span>
                    <input className="ed-field" maxLength={BAR_LIMITS.linkLabel} value={item.linkLabel} placeholder="Register now" onChange={(e) => setItem(item.id, { linkLabel: e.target.value })} />
                  </label>
                  <label>
                    <span className={label}>Look</span>
                    <select className="ed-field ed-select" value={item.theme} onChange={(e) => setItem(item.id, { theme: e.target.value as BarItem['theme'] })}>
                      {BAR_THEMES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className={label}>Last day (optional)</span>
                    <input type="date" className="ed-field" value={item.until} onChange={(e) => setItem(item.id, { until: e.target.value })} />
                  </label>
                  <fieldset className="sm:col-span-2">
                    <legend className={label}>Show it on</legend>
                    <div className="flex flex-wrap gap-x-5 gap-y-1">
                      {BAR_PLACES.map((p) => (
                        <label key={p.id} className="inline-flex min-h-10 items-center gap-2 text-caption text-ink">
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-[rgb(var(--brand))]"
                            checked={item.places[p.id]}
                            onChange={(e) => setItem(item.id, { places: { ...item.places, [p.id]: e.target.checked } })}
                          />
                          {p.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
            <Button
              variant="secondary"
              leftIcon={<Plus className="w-4 h-4" />}
              disabled={config.items.length >= BAR_LIMITS.items}
              onClick={() => setConfig({ ...config, items: [...config.items, blank()] })}
            >
              Add announcement
            </Button>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-caption text-ink-muted">{dirty ? 'You have changes visitors can’t see yet.' : 'On/Off and Showing apply at once.'}</p>
              <Button onClick={() => void save()} isLoading={saving} disabled={!dirty || switching}>
                Save changes
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
