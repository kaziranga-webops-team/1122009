"use client";

import { useState, type ReactNode } from "react";
import { cdnImage } from "@/lib/content/api";

/**
 * A picture from another site (YouTube logos and banners, for now), served
 * through Cloudinary at the size it is shown (cdnImage). Loading them straight
 * from the other site sent every visitor's browser to it for full-size files,
 * and YouTube's image server answers bursts like that with "429 Too Many
 * Requests", which the page showed as broken images. Cloudinary fetches each
 * picture once and serves it from its own cache.
 *
 * If a picture still fails, `fallback` shows in its place (nothing when not
 * given), never the browser's broken-image icon.
 */
export default function CdnImage({
  src,
  width,
  className,
  fallback = null,
}: {
  src: string;
  /** The widest it is drawn, in CSS pixels times two for sharp screens. */
  width: number;
  className?: string;
  fallback?: ReactNode;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) return <>{fallback}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={cdnImage(src, width)} alt="" loading="lazy" decoding="async" onError={() => setFailedSrc(src)} className={className} />
  );
}
