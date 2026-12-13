import type { ReactNode } from 'react';
import type { FxTone } from '@/components/portal/fx/shared';

export interface StackNotice {
  id: string;
  title: string;
  description?: ReactNode;
  tone?: FxTone;
  /** Overrides the Akasha label word (defaults to the tone word). */
  label?: string;
  /** ISO string, Date or a ready label ("now"). */
  time?: string | Date;
  unread?: boolean;
  /** Extra controls under the message (links, accept / decline...). */
  actions?: ReactNode;
}
