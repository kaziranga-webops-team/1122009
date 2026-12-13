import Link from "next/link";
import type { CSSProperties } from "react";
import type { BarItem } from "@/lib/content/announcementBar";

/** An announcement's link: inside the site, a page; outside, a new tab. Without one, plain text. */
export function Go({
  item,
  className,
  style,
  tabIndex,
  hidden,
  label,
  children,
}: {
  item: BarItem;
  className?: string;
  style?: CSSProperties;
  tabIndex?: number;
  hidden?: boolean;
  label?: string;
  children: React.ReactNode;
}) {
  const a11y = { "aria-hidden": hidden || undefined, "aria-label": label };
  if (!item.linkUrl) return <span className={className} style={style} {...a11y}>{children}</span>;
  return item.linkUrl.startsWith("/") ? (
    <Link href={item.linkUrl} className={className} style={style} tabIndex={tabIndex} {...a11y}>
      {children}
    </Link>
  ) : (
    <a href={item.linkUrl} target="_blank" rel="noopener noreferrer" className={className} style={style} tabIndex={tabIndex} {...a11y}>
      {children}
    </a>
  );
}
