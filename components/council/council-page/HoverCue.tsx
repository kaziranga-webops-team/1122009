"use client";

/** On hover (and keyboard focus within the card): "See full profile" over the photo. */
export default function HoverCue({ rounded = "" }: { rounded?: string }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-0 flex items-start justify-end p-3 opacity-0 transition-opacity duration-300 group-focus-within:opacity-100 group-hover:opacity-100 ${rounded}`}
    >
      <span className="rounded-full bg-[#f6b51e] px-3.5 py-1.5 text-[0.82rem] font-semibold text-[#1c130c] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.6)]">See full profile</span>
    </span>
  );
}
