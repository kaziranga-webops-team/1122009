'use client';

import { useScrollLock } from '@/lib/core/scrollLock';

// Stops the page behind the preview popup from scrolling while it is open.
export function usePreviewScrollLock(showPreviewModal: boolean) {
  useScrollLock(showPreviewModal);
}
