'use client';

import { UrlInput } from '@/components/portal/ui/UrlInput';
import type { EventFormState } from './useEventFormState';

// Cover image and rulebook links.
export function MediaSection({ form }: { form: EventFormState }) {
  const { coverImageUrl, setCoverImageUrl, rulebookUrl, setRulebookUrl } = form;

  return (
    <div id="ef-poster" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
      <h3 className="ed-subhead text-ink">
        Poster and rulebook
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-caption font-bold text-ink mb-1">Poster image</label>
          <UrlInput
            value={coverImageUrl}
            onChange={setCoverImageUrl}
            placeholder="https://images.unsplash.com/photo-..."
            errorMessage="Please enter a valid web link (e.g. https://images.unsplash.com/...)"
          />
        </div>

        <div>
          <label className="block text-caption font-bold text-ink mb-1">
            Rulebook Drive Link
          </label>
          <UrlInput
            value={rulebookUrl}
            onChange={setRulebookUrl}
            placeholder="https://drive.google.com/..."
            errorMessage="Please enter a valid web link (e.g. https://drive.google.com/...)"
          />
        </div>
      </div>
    </div>
  );
}
