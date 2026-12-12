'use client';

import React, { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/core/utils';

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  size?: 'sm' | 'md';
  containerClassName?: string;
  shortcut?: string;
  debounceMs?: number;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onChange,
      onClear,
      size = 'md',
      placeholder = 'Search…',
      className,
      containerClassName,
      shortcut,
      disabled,
      debounceMs = 150,
      ...props
    },
    ref
  ) => {
    const internalRef = useRef<HTMLInputElement>(null);
    const resolvedRef = (ref || internalRef) as React.RefObject<HTMLInputElement>;
    const [localValue, setLocalValue] = React.useState(value);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    React.useEffect(() => {
      setLocalValue(value);
    }, [value]);

    React.useEffect(() => {
      return () => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
      };
    }, []);

    const handleChange = (newVal: string) => {
      setLocalValue(newVal);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      if (debounceMs <= 0) {
        onChange(newVal);
      } else {
        timeoutRef.current = setTimeout(() => {
          onChange(newVal);
        }, debounceMs);
      }
    };

    const handleClear = () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setLocalValue('');
      onChange('');
      if (onClear) onClear();
      resolvedRef.current?.focus();
    };

    const isSm = size === 'sm';

    return (
      <div className={cn('relative flex items-center min-w-0', containerClassName)}>
        <Search
          className={cn(
            'absolute pointer-events-none text-ink-faint transition-colors',
            isSm ? 'left-3 w-3.5 h-3.5' : 'left-3.5 w-4 h-4'
          )}
          aria-hidden="true"
        />

        <input
          ref={resolvedRef}
          type="search"
          value={localValue}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            'w-full rounded-md border-[1.5px] border-ink/25 bg-surface-overlay dark:bg-surface-sunken text-ink placeholder:text-ink-faint',
            'transition-[border-color,box-shadow] duration-150',
            'hover:border-ink/45 focus:outline-none focus-visible:outline-none focus:border-brand',
            'focus:ring-[3px] focus:ring-brand/20',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            '[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden [&::-webkit-search-results-button]:hidden [&::-webkit-search-results-decoration]:hidden',
            isSm ? 'h-9 pl-9 pr-8 text-caption' : 'h-10 pl-10 pr-9 text-caption sm:text-sm',
            shortcut && !localValue && (isSm ? 'pr-9' : 'pr-11'),
            className
          )}
          {...props}
        />

        {localValue ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className={cn(
              'absolute rounded-full text-ink-faint hover:text-ink hover:bg-surface-sunken transition-colors',
              isSm ? 'right-2 p-1' : 'right-2.5 p-1'
            )}
          >
            <X className={cn(isSm ? 'w-3.5 h-3.5' : 'w-4 h-4')} />
          </button>
        ) : shortcut ? (
          <kbd
            className={cn(
              'absolute font-sign text-ink-faint bg-surface-sunken border border-hairline-strong rounded-[3px] px-1.5 pt-[0.2em] pb-[0.1em] pointer-events-none select-none',
              isSm ? 'right-2 text-[0.65rem]' : 'right-2.5 text-[0.7rem]'
            )}
            aria-hidden="true"
          >
            {shortcut}
          </kbd>
        ) : null}
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
