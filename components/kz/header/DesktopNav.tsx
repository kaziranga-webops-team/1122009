"use client";

import type { Dispatch, RefObject, SetStateAction } from "react";
import Link from "next/link";
import NavMenu from "./NavMenu";
import type { NavItem } from "./types";

/** Every page in one row, laptop and up; "The house" is a menu (see NavMenu). */
export default function DesktopNav({
  navRef,
  nav,
  lightText,
  isActive,
  openId,
  setOpenId,
  hoverOpen,
  hoverLeave,
  openedByHover,
  reduce,
}: {
  navRef: RefObject<HTMLElement | null>;
  nav: NavItem[];
  /** Light text while the bar sits over the dark page or a coloured hero. */
  lightText: boolean;
  isActive: (href: string) => boolean;
  openId: string | null;
  setOpenId: Dispatch<SetStateAction<string | null>>;
  hoverOpen: (id: string) => void;
  hoverLeave: () => void;
  openedByHover: RefObject<boolean>;
  reduce: boolean | null;
}) {
  const topLink = (active: boolean) =>
    `kz-focus relative inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-2.5 text-[0.9rem] font-medium transition-colors xl:text-[0.95rem] 2xl:px-3 2xl:text-[1.02rem] ${
      active
        ? lightText
          ? "text-[#f6b51e]"
          : "text-[#c8102e]"
        : lightText
          ? "text-[#f5e9cf]/85 hover:text-[#f5e9cf]"
          : "text-[#1c130c]/80 hover:text-[#1c130c]"
    }`;

  return (
    <nav ref={navRef} aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-0 xl:gap-0.5">
        {nav.map((item) => {
          if (!("links" in item)) {
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined} className={topLink(active)}>
                  {item.label}
                  {active && <span aria-hidden="true" className="absolute inset-x-3 bottom-1 h-[2px] bg-[#c8102e]" />}
                </Link>
              </li>
            );
          }
          return (
            <NavMenu
              key={item.id}
              item={item}
              openId={openId}
              setOpenId={setOpenId}
              hoverOpen={hoverOpen}
              hoverLeave={hoverLeave}
              openedByHover={openedByHover}
              isActive={isActive}
              topLink={topLink}
              reduce={reduce}
            />
          );
        })}
      </ul>
    </nav>
  );
}
