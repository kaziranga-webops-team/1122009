// A form can point to a Google Form: for the few the builder cannot make, or
// as a quick way out when one of ours has a problem. Only Google's own form
// links are accepted, so a house link can never send members anywhere else.

/** A pasted Google Form link, tidied and ready to open, or null when it is not one. */
export function googleFormLink(text: unknown): string | null {
  if (typeof text !== 'string' || !text.trim() || text.length > 600) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : `https://${text.trim()}`);
  } catch {
    return null;
  }
  if (url.port || url.username) return null;
  if (url.hostname === 'forms.gle') return /^\/[\w-]+\/?$/.test(url.pathname) ? `https://forms.gle${url.pathname}` : null;
  if (url.hostname !== 'docs.google.com') return null;
  // The organiser's own editing link works too: members get the form, not the editor.
  const id = url.pathname.match(/^\/(?:a\/[\w.-]+\/)?forms\/(?:u\/\d+\/)?d\/((?:e\/)?[\w-]{10,})(?:\/|$)/)?.[1];
  if (!id) return null;
  // Answers filled in ahead by the link ("Get pre-filled link") are kept.
  const filled = new URLSearchParams([...url.searchParams].filter(([k]) => k === 'usp' ? url.searchParams.get('usp') === 'pp_url' : k.startsWith('entry.')));
  return `https://docs.google.com/forms/d/${id}/viewform${filled.size ? `?${filled}` : ''}`;
}
