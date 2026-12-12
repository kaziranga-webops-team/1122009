'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/portal/ui/Button';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import type { ContentResource } from '@/lib/portal/permissions';
import { CONTENT_FIELDS } from '@/lib/portal/contentFields';
import { RESOURCE_LABELS } from '@/lib/portal/contentSchema';
import { FIRST_TENURE, tenureLabel } from '@/lib/council/council';
import { CardList } from './CardList';
import { FormModal } from './FormModal';
import { Sheet } from './Sheet';
import { Toolbar } from './Toolbar';
import { useArrange } from './useArrange';
import { useContentPermissions } from './useContentPermissions';
import { useContentRows } from './useContentRows';
import { useCouncilYears, useTenureField } from './useCouncilYears';
import { useFullWindow } from './useFullWindow';
import { useListView } from './useListView';
import { useRowEditor } from './useRowEditor';
import { useSheetScroll } from './useSheetScroll';
import { useWideScreen } from './useWideScreen';
import { nextTenure } from './utils';

/**
 * The editor for one kind of website content.
 *
 * On a wide screen it is a sheet: every field is a column, and the pencil
 * turns that one row into inputs, saved with the tick (or Enter) and
 * abandoned with the cross (or Esc). On a phone or tablet each entry is a
 * card, and editing opens a form in a pop-up.
 */
export function ContentManager({ resource }: { resource: ContentResource }) {
  const config = CONTENT_FIELDS[resource];
  const labels = RESOURCE_LABELS[resource];
  const wide = useWideScreen();
  // Lists the website shows in a set order are arranged by dragging rows, so
  // the number behind that order is never shown or typed.
  const hasOrder = config.fields.some((f) => f.name === 'sort_order');
  const formFields = useMemo(() => config.fields.filter((f) => f.name !== 'sort_order'), [config.fields]);

  const { rows, setRows, loading, loadError, query, setQuery, load } = useContentRows(resource);
  const sheet = useRef<HTMLDivElement>(null);

  const isCouncil = resource === 'council_members';
  const council = useCouncilYears(isCouncil, rows);
  const { years, year, showAll } = council;

  const { mayCreate, mayEdit, mayDelete } = useContentPermissions(resource);

  const editor = useRowEditor({
    resource,
    fields: config.fields,
    formFields,
    labels,
    hasOrder,
    isCouncil,
    council,
    rows,
    setRows,
    load,
    sheet,
  });
  const { editing, setEditing, cancel, deleting, setDeleting } = editor;

  const editKey = editing === 'new' ? 'new' : editing?.id ?? null;
  const scroll = useSheetScroll(sheet, wide, editKey);

  // The full form, on a wide screen: for a row with long text, or when one
  // line of inputs is too much at once. It edits the same values as the row.
  const [fullForm, setFullForm] = useState(false);
  useEffect(() => {
    if (!editing) setFullForm(false);
  }, [editing]);

  const headline = config.columns[0].name;
  const badgeColumns = useMemo(() => new Set(config.columns.filter((c) => c.type === 'badge').map((c) => c.name)), [config.columns]);
  // The sheet's columns: the row's name first, then every other field in form order.
  const sheetFields = useMemo(() => {
    const first = formFields.find((f) => f.name === headline);
    return first ? [first, ...formFields.filter((f) => f !== first)] : formFields;
  }, [formFields, headline]);

  const view = useListView({ resource, fields: config.fields, rows, headline, hasOrder, isCouncil, showAll, year, setEditing });
  const { sort, visible } = view;

  const arrange = useArrange({ resource, hasOrder, sort, isEditing: editing !== null, visible, rows, setRows, headline });

  const tenureFor = useTenureField(isCouncil, years, editor.form.tenure);

  const noun = labels.title.toLowerCase();
  const orderHelp = arrange.canArrange
    ? 'Drag a row by its grip to change where it shows on the website.'
    : sort !== 'site'
      ? 'Choose “Website order” to arrange this list by dragging.'
      : '';
  const nextYear = nextTenure(years[0] ?? FIRST_TENURE);
  const showSheet = wide && (visible.length > 0 || editing === 'new');
  useFullWindow(showSheet);

  return (
    <div data-sheet-manager className="space-y-4">
      <Toolbar
        council={council}
        view={view}
        isCouncil={isCouncil}
        rows={rows}
        loading={loading}
        loadError={loadError}
        query={query}
        setQuery={setQuery}
        labels={labels}
        noun={noun}
        nextYear={nextYear}
        hasOrder={hasOrder}
        orderHelp={orderHelp}
        orderNote={arrange.orderNote}
        wide={wide}
        mayCreate={mayCreate}
        addDisabled={editing === 'new' && wide}
        onRefresh={() => void load()}
        onCreate={editor.openCreate}
      />

      {/* ─── List ─── */}
      {loadError ? (
        <EmptyState title="Could not load this list" description={loadError} action={<Button size="sm" onClick={() => void load()}>Try again</Button>} />
      ) : loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-sunken" />
          ))}
        </div>
      ) : !showSheet && visible.length === 0 ? (
        <EmptyState
          title={query ? 'Nothing matches that search' : isCouncil && !showAll ? `No one in the ${tenureLabel(year)} council yet` : `No ${noun} yet`}
          description={query ? 'Try a different word.' : undefined}
          action={mayCreate && !query ? <Button size="sm" onClick={editor.openCreate}>Add the first one</Button> : undefined}
        />
      ) : showSheet ? (
        <Sheet
          sheet={sheet}
          scroll={scroll}
          editor={editor}
          arrange={arrange}
          sheetFields={sheetFields}
          headline={headline}
          badgeColumns={badgeColumns}
          isCouncil={isCouncil}
          tenureFor={tenureFor}
          mayEdit={mayEdit}
          mayDelete={mayDelete}
          onOpenForm={() => setFullForm(true)}
        />
      ) : (
        <CardList
          columns={config.columns}
          headline={headline}
          arrange={arrange}
          mayEdit={mayEdit}
          mayDelete={mayDelete}
          onEdit={editor.openEdit}
          onDelete={setDeleting}
        />
      )}

      {/* ─── Phones and tablets: the form in a pop-up ─── */}
      <FormModal
        editor={editor}
        isOpen={editing !== null && (!wide || fullForm)}
        // On a wide screen closing the form goes back to the row, edits kept.
        onClose={() => (wide ? setFullForm(false) : cancel())}
        singular={labels.singular}
        formFields={formFields}
        isCouncil={isCouncil}
        tenureFor={tenureFor}
      />

      <ConfirmModal
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => void editor.confirmDelete()}
        isLoading={editor.busyDelete}
        variant="danger"
        title={`Delete this ${labels.singular}?`}
        message={`"${String(deleting?.[headline] ?? '')}" will be removed from the website immediately. This cannot be undone, though the deleted row is kept in the audit log.`}
        confirmText="Delete"
      />
    </div>
  );
}
