import Link from "next/link";
import type { ForestPhoto } from "@/lib/kaziranga/photos";

const src = (p: ForestPhoto, w: number) => `/images/kaziranga/${p.file}-${w}.webp`;
const commonsPage = (p: ForestPhoto) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.commons.replace(/ /g, "_"))}`;

/**
 * A photo from Wikimedia Commons with its photographer and licence under it,
 * as the licences ask. It is mounted like a print: an ivory border and a fine
 * line inside the picture, as on the home page's Kaziranga card. `crop` sets
 * the shape (aspect classes); without it the photo keeps its own.
 */
export default function Photo({
  photo,
  sizes,
  crop = "",
  frame = "print",
  first = false,
  dark = false,
  creditClass = "",
  href,
}: {
  photo: ForestPhoto;
  sizes: string;
  crop?: string;
  /** `woven` adds the gamosa weave round the print: one picture on the page. `none` is for the opening one, edge to edge. */
  frame?: "print" | "woven" | "none";
  /** The page's opening picture: loads at once. */
  first?: boolean;
  /** On a dark ground. */
  dark?: boolean;
  creditClass?: string;
  /** Makes the picture itself a link. The credit under it stays its own. */
  href?: string;
}) {
  const [w, h] = photo.size;
  const picture = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src(photo, photo.widths[1])}
      srcSet={photo.widths.map((x) => `${src(photo, x)} ${x}w`).join(", ")}
      sizes={sizes}
      width={w}
      height={h}
      alt={photo.alt}
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : undefined}
      decoding="async"
      className={`block h-auto w-full object-cover ${crop}`}
    />
  );
  const mounted =
    frame === "none" ? (
      picture
    ) : (
      <div className={`bg-[#fffaf0] p-2 shadow-[0_1px_2px_rgba(28,19,12,0.25),0_18px_30px_-20px_rgba(28,19,12,0.6)] sm:p-2.5 ${frame === "woven" ? "ed-woven" : ""}`}>
        <div className="relative">
          {picture}
          <span aria-hidden="true" className="pointer-events-none absolute inset-2 border border-[#fffaf0]/60 sm:inset-2.5" />
        </div>
      </div>
    );
  return (
    <figure>
      {href ? (
        <Link href={href} className="kz-focus block">
          {mounted}
        </Link>
      ) : (
        mounted
      )}
      <figcaption className={`mt-2 text-[0.82rem] leading-snug ${dark ? "text-[#f5e9cf]/75" : "text-[#5e4a35]"} ${creditClass}`}>
        Photo by {photo.by},{" "}
        <a href={commonsPage(photo)} target="_blank" rel="noopener noreferrer" className="kz-focus underline decoration-current/40 underline-offset-2 hover:decoration-current">
          {photo.licence}
        </a>
      </figcaption>
    </figure>
  );
}
