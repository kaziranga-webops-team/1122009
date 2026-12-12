import React from 'react';
import { cn } from '@/lib/core/utils';
import { OrnateDivider } from '@/components/portal/patterns/Ornate';
import { TruckArtPanel } from '@/components/portal/patterns/TruckArt';

interface SectionHeadingProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Right-aligned actions — a link or button, kept to one or two. */
  actions?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
  /** A small truck-art plate above the title ("Up next", "Admin"). */
  eyebrow?: React.ReactNode;
  /** A short lotus divider under the heading. Quiet; fine on every section. */
  ornate?: boolean;
}

const titleSize = {
  sm: 'text-title',
  md: 'text-title-lg',
  lg: 'text-display-sm',
};

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  title,
  description,
  actions,
  size = 'md',
  className,
  as: Tag = 'h2',
  eyebrow,
  ornate = false,
}) => (
  <div className={cn('space-y-3', className)}>
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="space-y-2 min-w-0">
        {eyebrow && (
          <TruckArtPanel size="sm" tone="night">
            {eyebrow}
          </TruckArtPanel>
        )}
        <Tag className={cn('font-display text-ink', titleSize[size])}>{title}</Tag>
        {description && <p className="text-caption text-ink-muted max-w-prose">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
    {ornate && <OrnateDivider motif="lotus" className="max-w-[16rem] opacity-80" />}
  </div>
);

/** A band of the page. `divided` opens it with an ornate lotus divider. */
export const Section: React.FC<
  React.HTMLAttributes<HTMLElement> & { divided?: boolean }
> = ({ className, divided = false, children, ...props }) => (
  <section className={cn('space-y-5', divided && 'pt-8 mt-8', className)} {...props}>
    {divided && <OrnateDivider motif="diamond" className="-mt-2 mb-6 opacity-70" />}
    {children}
  </section>
);
