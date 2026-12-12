"use client";

import { useState } from "react";
import { logoFor, type Community } from "@/lib/communities/communities";

/**
 * A community's badge, made like a sew-on patch: a coloured disc with a
 * stitched ring inside the edge. The icon is always drawn; the logo (from
 * /public/images/communities/<slug>.png, or `logo` in lib/communities/communities.ts) is
 * laid on top once it has loaded, so a missing logo simply leaves the icon.
 */
export default function CommunityPatch({ c, size = 88, className = "" }: { c: Community; size?: number; className?: string }) {
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full shadow-[0_10px_18px_-12px_rgba(28,19,12,0.6),inset_0_-3px_0_rgba(0,0,0,0.12)] ${className}`}
      style={{ width: size, height: size, background: c.bg, color: c.ink }}
    >
      {/* the stitching */}
      <span aria-hidden="true" className="absolute inset-[7%] rounded-full border-[1.5px] border-dashed border-current opacity-45" />
      {state !== "ok" && <c.Icon aria-hidden="true" strokeWidth={1.7} className="relative" style={{ width: size * 0.4, height: size * 0.4 }} />}
      {state !== "missing" && (
        // A plain <img>: a logo that is not uploaded yet should fail quietly,
        // not go through the image optimiser.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoFor(c)}
          alt={state === "ok" ? `${c.name} logo` : ""}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onLoad={() => setState("ok")}
          onError={() => setState("missing")}
          className={`absolute inset-[12%] h-[76%] w-[76%] rounded-full object-contain transition-opacity duration-200 ${state === "ok" ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </span>
  );
}
