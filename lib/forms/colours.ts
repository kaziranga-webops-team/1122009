// The colours an organiser can give a form: the ground it is filled in on,
// with matching papers, lines and buttons. The values are in
// app/styles/portal/form-colours.css, for day and night; an element with
// data-form-colour="river" (and everything inside it) wears that colour.

export const FORM_COLOURS = [
  { id: 'cream', name: 'Cream' },
  { id: 'marigold', name: 'Marigold' },
  { id: 'clay', name: 'Clay' },
  { id: 'lotus', name: 'Lotus' },
  { id: 'dusk', name: 'Dusk' },
  { id: 'river', name: 'River' },
  { id: 'lagoon', name: 'Lagoon' },
  { id: 'leaf', name: 'Leaf' },
] as const;

export type FormColour = (typeof FORM_COLOURS)[number]['id'];

/** A saved colour, or the house's cream when there is none (or it is not one of ours). */
export const formColour = (v: unknown): FormColour => FORM_COLOURS.find((c) => c.id === v)?.id ?? 'cream';
