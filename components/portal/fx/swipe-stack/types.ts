import type { ReactNode } from 'react';

export interface SwipeStackItem {
  id: string;
}

export interface SwipeStackRenderState {
  /** 0 = front card. */
  depth: number;
  /** A card peeking behind the front one: hide its content. */
  muted: boolean;
  expanded: boolean;
  /** Whether controls inside the card should be tabbable. */
  tabbable: boolean;
  /** Throw the card off to the right (button / programmatic dismiss). */
  dismiss: () => void;
}

export interface SwipeStackProps<T extends SwipeStackItem> {
  /** Newest first. */
  items: T[];
  renderItem: (item: T, state: SwipeStackRenderState) => ReactNode;
  /** Accessible label for each card (read by screen readers on focus). */
  getLabel: (item: T) => string;
  /** The user swiped / clicked / keyed a card away. Remove it from `items`. */
  onDismiss?: (id: string) => void;
  /** Click on a card when the stack is expanded (or only one card). */
  onItemClick?: (item: T) => void;
  /** True while hovered, focused, pinned open, or being dragged. */
  onActiveChange?: (active: boolean) => void;
  anchor?: 'top' | 'bottom';
  /** Fan out on hover / focus (default true). */
  expandOnHover?: boolean;
  /** Force the expanded list (e.g. a "Show all" toggle outside). */
  expanded?: boolean;
  peek?: number;
  visibleBehind?: number;
  gap?: number;
  /** aria-label of the <ol>. */
  label?: string;
  className?: string;
  /** Extra classes on every card wrapper (<article>). */
  cardClassName?: string;
}

export interface Drag {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  dx: number;
  axis: 'x' | 'y' | null;
  samples: { t: number; x: number }[];
}
