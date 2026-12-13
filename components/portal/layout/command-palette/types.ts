import type React from 'react';

export interface CommandItem {
  id: string;
  label: string;
  category: 'Navigation' | 'Organise' | 'House admin' | 'Quick Actions' | 'Competitions';
  icon: React.ElementType;
  hint?: string;
  onSelect: () => void;
  keywords?: string[];
}
