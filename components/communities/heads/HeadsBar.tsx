import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { faceOnly, headFaces, type CommunityHead } from "@/lib/communities/heads";

const FACE = "relative h-7 w-7 shrink-0 rounded-full ring-2 ring-[#fffaf0] sm:h-10 sm:w-10";

/** The way to all the community heads, above the communities: a thin line with three faces, how many more, and its name. It stays still under the pointer. */
export default function HeadsBar({ heads }: { heads: CommunityHead[] }) {
  if (!heads.length) return null;
  const faces = headFaces(heads);
  const more = heads.length - faces.length;
  return (
    <Link href="/communities/heads" className="kz-focus mb-3 flex items-center min-h-11 gap-2.5 rounded-[12px] bg-[#fffaf0] px-2.5 py-1.5 text-[#1c130c] sm:mb-4 sm:gap-4 sm:px-4">
      <span aria-hidden="true" className="flex shrink-0 -space-x-2 sm:-space-x-2.5">
        {faces.map((h, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={h.name} src={faceOnly(h.image)} alt="" width={40} height={40} decoding="async" className={`${FACE} bg-[#efe0bd] object-cover object-top`} style={{ zIndex: faces.length - i }} />
        ))}
        {more > 0 && <span className={`${FACE} grid place-items-center bg-[#c8102e] pl-1.5 text-[0.65rem] font-bold tabular-nums text-[#fffaf0] sm:pl-2 sm:text-[0.85rem]`}>+{more}</span>}
      </span>
      <span className="kz-serif min-w-0 flex-1 text-[clamp(0.8rem,3.7vw,1.1rem)] leading-tight sm:text-[1.2rem]">Meet the community heads</span>
      <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
    </Link>
  );
}
