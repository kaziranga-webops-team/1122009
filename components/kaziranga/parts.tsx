import type { ReactNode } from "react";

export const WRAP = "mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12";
export const BAND = "py-14 md:py-24";
export const HALF = "(min-width: 1024px) 45vw, 92vw";
/** Room for the header when a jump link lands on a section. */
export const LAND = "scroll-mt-16";

/** Facts as a ruled list: a name on the left, what it is on the right. */
export function Facts({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="self-start border-t-2 border-[#1c130c]">
      {items.map((f) => (
        <div key={f.label} className="grid gap-x-6 gap-y-0.5 border-b border-[#1c130c]/20 py-3.5 sm:grid-cols-[12rem_1fr]">
          <dt className="text-[#5e4a35]">{f.label}</dt>
          <dd className="text-[1.06rem] font-semibold leading-snug">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Short pieces of text side by side, each under its own title. */
export function Notes({ items, className = "", rule = "" }: { items: { title: string; text: string }[]; className?: string; rule?: string }) {
  return (
    <div className={`grid gap-x-12 gap-y-8 ${className}`}>
      {items.map((n) => (
        <div key={n.title} className={rule && `border-t-2 pt-4 ${rule}`}>
          <h3 className="kz-serif text-[1.5rem]">{n.title}</h3>
          <p className="kz-body mt-1.5 max-w-[38rem]">{n.text}</p>
        </div>
      ))}
    </div>
  );
}

export function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="kz-focus font-semibold underline decoration-[#c8102e] decoration-2 underline-offset-4 hover:text-[#c8102e]">
      {children}
    </a>
  );
}
