import Link from "next/link";
import HeadPortrait from "@/components/communities/heads/HeadPortrait";
import type { Community } from "@/lib/communities/communities";
import { faceOnly } from "@/lib/communities/heads";

/**
 * One head at a glance: the face in a circle, the name and the role under it
 * (or beside it, for someone alone on a card). It stays still.
 */
export default function HeadFace({ c, name, role, image, href, beside = false, size }: { c: Pick<Community, "slug" | "bg">; name: string; role: string; image?: string; href?: string; beside?: boolean; /** The circle, as classes. */ size: string }) {
  const outside = href?.startsWith("http");
  return (
    <li className={`relative flex min-w-0 ${beside ? "items-center gap-4 sm:gap-5" : "flex-1 flex-col items-center text-center"}`}>
      <HeadPortrait name={name} image={image && faceOnly(image)} c={c} sizes="120px" className={`!aspect-square shrink-0 rounded-full ring-[3px] ring-[#fffaf0] ${size}`} />
      <div className={`min-w-0 ${beside ? "" : "mt-2 w-full"}`}>
        <h3 className={`kz-serif break-words leading-[1.15] ${beside ? "text-[1.3rem] sm:text-[1.45rem]" : "text-[1.05rem] sm:text-[1.15rem]"}`}>
          {href ? (
            <Link href={href} target={outside ? "_blank" : undefined} rel={outside ? "noopener noreferrer" : undefined} className="kz-focus after:absolute after:inset-0 after:z-[1]">
              {name}
            </Link>
          ) : (
            name
          )}
        </h3>
        <p className="text-[0.92rem] font-semibold opacity-90">{role}</p>
      </div>
    </li>
  );
}
