'use client';

import React, { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useCommands } from './useCommands';
import { CommandRow } from './CommandRow';
import type { CommandItem } from './types';
import { setPageQuery, usePageSearchState } from '@/lib/portal/pageSearch';

/** Does the label, group or any keyword contain what was typed? */
export function filterCommands(commands: CommandItem[], query: string): CommandItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return commands;
  return commands.filter(
    (cmd) =>
      cmd.label.toLowerCase().includes(q) ||
      cmd.category.toLowerCase().includes(q) ||
      (cmd.keywords || []).some((kw) => kw.toLowerCase().includes(q))
  );
}

const WIDE = '(min-width: 640px)';
const useWide = () =>
  useSyncExternalStore(
    (fn) => {
      const mq = window.matchMedia(WIDE);
      mq.addEventListener('change', fn);
      return () => mq.removeEventListener('change', fn);
    },
    () => window.matchMedia(WIDE).matches,
    () => false
  );

/**
 * Search where you type it: the top bar's search box is the field, and the
 * results drop down right under it. Nothing covers or blurs the page.
 * ⌘K / Ctrl+K (or anything that sends 'open-command-palette') puts the
 * cursor in it; arrows move through the results, Enter opens one, Escape or
 * a click elsewhere closes the list.
 *
 * Phones: the list spans the top bar (the box itself is narrow there), so
 * the box sits in a wrapper that is only positioned from tablets up.
 *
 * On a page that claims the search (usePageSearch, e.g. the events page),
 * the box filters that page as you type instead: it says what it searches,
 * and no results list opens, because the page itself is the result.
 */
export function InlineSearch() {
  const page = usePageSearchState();
  const forPage = page.placeholder !== null;
  const [ownQuery, setOwnQuery] = useState('');
  const query = forPage ? page.query : ownQuery;
  const setQuery = forPage ? setPageQuery : setOwnQuery;
  const [listOpen, setOpen] = useState(false);
  const open = listOpen && !forPage;
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const wide = useWide();
  const listId = useId();

  const close = () => {
    setOpen(false);
    setQuery('');
    setSelected(0);
    inputRef.current?.blur();
  };

  const commands = useCommands(close, open);
  const results = useMemo(() => filterCommands(commands, query), [commands, query]);

  // ⌘K / Ctrl+K and the old "open the palette" event both land the cursor here.
  useEffect(() => {
    const focus = () => {
      inputRef.current?.focus();
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        focus();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('open-command-palette', focus);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('open-command-palette', focus);
    };
  }, []);

  // A click or tap anywhere else closes the list.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setSelected(0);
      }
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // Keep the highlighted result in view as the arrows move.
  useEffect(() => {
    listRef.current?.querySelector('[data-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const n = Math.max(1, results.length);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setSelected((s) => (s + 1) % n);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelected((s) => (s - 1 + n) % n);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // On a searching page the list below is already filtered; Enter just leaves the box.
      if (forPage) inputRef.current?.blur();
      else results[selected]?.onSelect();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  return (
    <div ref={boxRef} className="flex-1 min-w-0 sm:relative sm:max-w-[420px]">
      <label
        className={`flex h-10 items-center gap-2.5 rounded-[10px] border bg-surface-raised pl-3.5 pr-1.5 text-ink-muted transition-colors
          ${open ? 'border-hairline-strong ring-2 ring-brand/15' : 'border-hairline hover:border-hairline-strong'}`}
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={forPage ? page.placeholder! : 'Search events, people and pages'}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder={forPage ? page.placeholder! : wide ? 'Search events, people, pages…' : 'Search'}
          className="min-w-0 flex-1 bg-transparent text-[0.9rem] text-ink placeholder:text-ink-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelected(0);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-sunken hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        ) : (
          <kbd className="hidden shrink-0 items-center rounded-full border border-hairline bg-surface px-2 py-[3px] font-[inherit] text-[0.75rem] font-bold sm:inline-flex">
            ⌘K
          </kbd>
        )}
      </label>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            // Phones: across the top bar. Tablets up: under the box, a little wider than it.
            className="absolute inset-x-3 top-full z-40 mt-1 overflow-hidden rounded-2xl border border-hairline bg-surface-overlay shadow-e-3
              sm:inset-x-auto sm:left-0 sm:mt-2 sm:w-[max(100%,26rem)]"
          >
            <div ref={listRef} id={listId} role="listbox" aria-label="Search results" className="max-h-[min(26rem,60vh)] space-y-0.5 overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="px-3 py-6 text-center text-caption text-ink-muted">
                  Nothing matches &ldquo;{query}&rdquo;. Try an event&apos;s name or a page like &ldquo;Leaderboard&rdquo;.
                </p>
              ) : (
                results.map((cmd, i) => (
                  <CommandRow key={cmd.id} cmd={cmd} isSelected={i === selected} onHover={() => setSelected(i)} />
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
