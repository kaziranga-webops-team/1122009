import type { EventItem } from '@/types/portal';

export interface EventFormProps {
  initialData?: Partial<EventItem>;
  onSubmit: (
    data: Omit<EventItem, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
  ) => Promise<void>;
  isLoading?: boolean;
}
