import type { Person } from "@/components/council/council-page/types";
import { tenureLabel } from "@/lib/council/council";

/** For someone who served before: the role they had then ("2025–26: Graphic Designer"). */
export default function PastTerm({ p, className = "" }: { p: Person; className?: string }) {
  if (!p.before) return null;
  return (
    <p className={`text-[0.82rem] leading-snug sm:text-[0.88rem] ${className}`}>
      {tenureLabel(p.before.tenure)}: {p.before.role}
    </p>
  );
}
