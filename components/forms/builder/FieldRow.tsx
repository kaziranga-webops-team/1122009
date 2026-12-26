'use client';

import React from 'react';
import { GitBranch, GripVertical } from 'lucide-react';
import { Reorder, useDragControls, useReducedMotion } from 'framer-motion';
import type { FormField } from '@/lib/forms/types';
import { FIELD_TYPES } from '@/lib/forms/logic';
import { cn } from '@/lib/core/utils';
import { FIELD_ICONS, fieldTint } from './fieldIcons';

/**
 * One question in the list. Closed: a row with its number, words and kind, and
 * a handle to drag it by (or the arrow keys while the handle is focused).
 * Open: whatever is passed as `children`, in its place.
 */
export const FieldRow: React.FC<{
  field: FormField;
  number: number | null;
  open: boolean;
  onOpen: () => void;
  onNudge: (dir: -1 | 1) => void;
  onDropped: () => void;
  children: React.ReactNode;
}> = ({ field, number, open, onOpen, onNudge, onDropped, children }) => {
  const controls = useDragControls();
  const reduce = useReducedMotion();
  const Icon = FIELD_ICONS[field.type];
  const kind = FIELD_TYPES.find((t) => t.type === field.type)?.label ?? field.type;
  const section = field.type === 'section';

  return (
    <Reorder.Item
      value={field.id}
      as="li"
      layout="position"
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDropped}
      transition={{ duration: reduce ? 0 : 0.18, ease: 'easeOut' }}
      whileDrag={{ zIndex: 20 }}
      className="relative"
    >
      {open ? (
        children
      ) : (
        <div className={cn('flex items-stretch rounded-[12px] border border-hairline bg-surface-raised transition-colors hover:border-hairline-strong', section && 'mt-3 first:mt-0')}>
          <button
            type="button"
            aria-label={`Move ${field.label || 'question'}: drag, or press the up and down arrows`}
            onPointerDown={(e) => controls.start(e)}
            onKeyDown={(e) => {
              const dir = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
              if (!dir) return;
              e.preventDefault();
              onNudge(dir);
            }}
            className="grid w-11 shrink-0 cursor-grab touch-none place-items-center rounded-l-[12px] text-ink-faint hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 rounded-r-[12px] py-2.5 pr-3 sm:py-3 sm:pr-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">
            <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-[8px]', fieldTint(field.type))}>
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className={cn('line-clamp-2 text-ink sm:line-clamp-1', section ? 'kz-serif text-[1.125rem]' : 'text-[0.9375rem] font-semibold')}>
                {number !== null && <span className="mr-1.5 font-normal text-ink-faint nums">{number}</span>}
                {field.label || <span className="text-ink-faint">Untitled question</span>}
                {field.required && <span className="text-accent"> *</span>}
              </span>
              <span className="flex items-center gap-2 text-[0.8125rem] text-ink-muted">
                {kind}
                {field.showIf && (
                  <span className="inline-flex items-center gap-1 text-brand">
                    <GitBranch className="h-3 w-3" aria-hidden /> Only sometimes
                  </span>
                )}
              </span>
            </span>
          </button>
        </div>
      )}
    </Reorder.Item>
  );
};
