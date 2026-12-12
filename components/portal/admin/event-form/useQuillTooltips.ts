'use client';

import { useEffect } from 'react';

// The description editor's toolbar buttons come without labels, so this adds
// hover titles and screen-reader labels once Quill has rendered them.
export function useQuillTooltips() {
  useEffect(() => {
    const tooltips: Record<string, string> = {
      '.ql-size': 'Font Size',
      '.ql-header': 'Heading Style (Paragraph / H1 / H2 / H3)',
      '.ql-bold': 'Bold (Ctrl+B)',
      '.ql-italic': 'Italic (Ctrl+I)',
      '.ql-underline': 'Underline (Ctrl+U)',
      '.ql-strike': 'Strikethrough',
      '.ql-color': 'Text Color',
      '.ql-background': 'Background Highlight Color',
      '.ql-align': 'Text Alignment (Left / Center / Right / Justify)',
      '.ql-list[value="ordered"]': 'Numbered List',
      '.ql-list[value="bullet"]': 'Bulleted List',
      '.ql-link': 'Insert Web Link',
      '.ql-clean': 'Clear All Formatting',
    };

    const attachTooltips = () => {
      Object.entries(tooltips).forEach(([selector, title]) => {
        document.querySelectorAll(selector).forEach((el) => {
          if (!el.getAttribute('title')) {
            el.setAttribute('title', title);
            el.setAttribute('aria-label', title);
          }
        });
      });
    };

    const timeout = setTimeout(attachTooltips, 100);
    const interval = setInterval(attachTooltips, 500);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, []);
}
