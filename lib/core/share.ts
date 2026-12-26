/**
 * Share a link through the phone's share sheet, or copy it where there is
 * none. Says what happened, so the caller can tell the reader.
 */
export async function shareLink({ title, text, path }: { title: string; text: string; path: string }): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  const url = new URL(path, window.location.origin).href;
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (e) {
      // Closing the sheet is a choice; anything else falls back to the link.
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
