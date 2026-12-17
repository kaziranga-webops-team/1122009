'use client';

import { UrlInput } from '@/components/portal/ui/UrlInput';
import { ImageField } from '@/components/portal/admin/ImageField';
import type { EventFormState } from './useEventFormState';

// The poster (upload to the house's Cloudinary, or a link) and the rulebook link.
export function MediaSection({ form }: { form: EventFormState }) {
  const { coverImageUrl, setCoverImageUrl, rulebookUrl, setRulebookUrl } = form;

  return (
    <div id="ef-poster" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
      <h3 className="ed-subhead text-ink">
        Poster and rulebook
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ImageField
          id="ef-poster-image"
          label="Poster"
          hint="A tall poster (4:5, like 1080 × 1350) shows best. JPG, PNG or WebP under 8 MB, or paste a link."
          value={coverImageUrl}
          onChange={setCoverImageUrl}
        />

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
