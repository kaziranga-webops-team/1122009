'use client';

import { useState } from 'react';
import type React from 'react';
import { useToast } from '@/components/portal/ui/Toast';
import type { ContentResource } from '@/lib/portal/permissions';
import type { FieldConfig } from '@/lib/portal/contentFields';
import {
  ContentApiError,
  createContent,
  type LocationNote,
  deleteContent,
  updateContent,
  type ContentRow,
} from '@/lib/portal/contentClient';
import { FIRST_TENURE } from '@/lib/council/council';
import type { CouncilYears } from './useCouncilYears';
import { blankRow, fromLocalInput, tenureOfRow, toLocalInput } from './utils';

interface RowEditorOptions {
  resource: ContentResource;
  fields: FieldConfig[];
  formFields: FieldConfig[];
  labels: { title: string; singular: string };
  hasOrder: boolean;
  isCouncil: boolean;
  council: Pick<CouncilYears, 'years' | 'year' | 'showAll'>;
  rows: ContentRow[];
  setRows: React.Dispatch<React.SetStateAction<ContentRow[]>>;
  load: (quiet?: boolean) => Promise<void>;
  sheet: React.RefObject<HTMLDivElement | null>;
}

/**
 * The row being edited (or added) and the one waiting to be deleted: their
 * values, errors, and the saves that send them to the server.
 */
export function useRowEditor({
  resource,
  fields,
  formFields,
  labels,
  hasOrder,
  isCouncil,
  council: { years, year, showAll },
  rows,
  setRows,
  load,
  sheet,
}: RowEditorOptions) {
  const toast = useToast();
  const [editing, setEditing] = useState<ContentRow | 'new' | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [initial, setInitial] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<ContentRow | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const dirty = editing !== null && JSON.stringify(form) !== initial;

  /** Starts editing a row (or a new one), after asking before unsaved changes are dropped. */
  function begin(target: ContentRow | 'new', values: Record<string, unknown>) {
    if (dirty && !window.confirm('Discard the changes you have not saved?')) return;
    // The pencil keeps focus otherwise, and the browser scrolls the sheet to
    // where it thinks that frozen button sits once the row changes.
    (document.activeElement as HTMLElement | null)?.blur();
    setFieldErrors({});
    setForm(values);
    setInitial(JSON.stringify(values));
    setEditing(target);
  }

  function openCreate() {
    const blank = blankRow(fields);
    if (isCouncil) blank.tenure = showAll ? years[0] ?? FIRST_TENURE : year;
    begin('new', blank);
    sheet.current?.scrollTo({ top: 0 });
  }

  function openEdit(row: ContentRow) {
    begin(
      row,
      Object.fromEntries(
        fields.map((f) => [
          f.name,
          f.type === 'datetime'
            ? toLocalInput(row[f.name])
            : f.type === 'boolean'
              ? Boolean(row[f.name])
              : isCouncil && f.name === 'tenure'
                ? tenureOfRow(row)
                : (row[f.name] ?? ''),
        ])
      )
    );
  }

  function cancel(ask = false) {
    if (saving) return;
    if (ask && dirty && !window.confirm('Discard the changes you have not saved?')) return;
    setEditing(null);
    setFieldErrors({});
  }

  async function save() {
    if (!editing || saving) return;
    setSaving(true);
    setFieldErrors({});

    const payload: Record<string, unknown> = {};
    for (const f of formFields) {
      if (f.lockedAfterCreate && editing !== 'new') continue;
      payload[f.name] = f.type === 'datetime' ? fromLocalInput(String(form[f.name] ?? '')) : form[f.name];
    }
    // Something new joins the end of the website's order; drag it to move it.
    if (editing === 'new' && hasOrder) {
      payload.sort_order = Math.min(100000, rows.reduce((m, r) => Math.max(m, Number(r.sort_order) || 0), 0) + 10);
    }

    try {
      // The saved row comes back from the server and goes straight into the
      // list, so the change shows the moment it is saved; the full list then
      // refreshes quietly behind it (others may have changed it meanwhile).
      if (editing === 'new') {
        const { row, location } = await createContent(resource, payload);
        if (row) setRows((list) => [...list, row]);
        toast.success(`${labels.singular[0].toUpperCase()}${labels.singular.slice(1)} added`, 'It is live on the website now.');
        tellLocation(location);
      } else {
        const { row, ignored, location } = await updateContent(resource, editing.id, payload);
        if (row) setRows((list) => list.map((r) => (r.id === row.id ? row : r)));
        if (ignored?.length) toast.success('Saved', `Some fields were not yours to change: ${ignored.join(', ')}.`);
        else toast.success('Saved', 'The website has been updated.');
        tellLocation(location);
      }
      setEditing(null);
      void load(true);
    } catch (e) {
      if (e instanceof ContentApiError) {
        if (e.fieldErrors) setFieldErrors(e.fieldErrors);
        toast.error('Could not save', e.message);
      } else {
        toast.error('Could not save', (e as Error).message);
      }
    } finally {
      setSaving(false);
    }
  }

  /** Meetups are placed on the map by the server from their venue; say where, or why not. */
  function tellLocation(location: LocationNote | undefined) {
    if (!location) return;
    if (location.status === 'found' || location.status === 'manual') toast.toast({ tone: 'info', title: 'On the map', description: location.message });
    else toast.toast({ tone: 'warning', title: location.status === 'approximate' ? 'Pinned to the city' : 'Not on the map yet', description: location.message });
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusyDelete(true);
    try {
      await deleteContent(resource, deleting.id);
      toast.success('Deleted', `The ${labels.singular} has been removed from the website.`);
      setDeleting(null);
      await load(true);
    } catch (e) {
      toast.error('Could not delete', (e as Error).message);
    } finally {
      setBusyDelete(false);
    }
  }

  const set = (name: string) => (v: unknown) => setForm((s) => ({ ...s, [name]: v }));

  return {
    editing,
    setEditing,
    form,
    set,
    fieldErrors,
    saving,
    deleting,
    setDeleting,
    busyDelete,
    openCreate,
    openEdit,
    cancel,
    save,
    confirmDelete,
  };
}

export type RowEditor = ReturnType<typeof useRowEditor>;
