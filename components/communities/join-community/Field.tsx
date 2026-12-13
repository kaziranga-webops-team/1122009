"use client";

/** A field's label, with "(optional)" after it when asked. */
export function Label({ htmlFor, children, optional }: { htmlFor?: string; children: React.ReactNode; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[0.92rem] font-semibold text-[#1c130c]">
      {children}
      {optional && <span className="font-normal text-[#5e4a35]/80"> (optional)</span>}
    </label>
  );
}

/** A field's error line; nothing when there is no error. */
export function Err({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-[0.85rem] font-medium text-[#c8102e]">
      {text}
    </p>
  );
}
