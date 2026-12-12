'use client';

import { useEffect } from 'react';

// Stops the page behind the preview popup from scrolling while it is open.
export function usePreviewScrollLock(showPreviewModal: boolean) {
  useEffect(() => {
    if (showPreviewModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showPreviewModal]);
}
