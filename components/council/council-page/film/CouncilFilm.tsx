"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRootClass } from "@/lib/core/useRootClass";
import { preload } from "react-dom";
import { SkipForward } from "lucide-react";
import { smallerCopies } from "@/lib/content/api";
import { POSTER_SIZES } from "@/components/council/council-page/Poster";
import { CoverTitle } from "@/components/council/council-page/Cover";
import { smallPoster } from "@/components/council/council-page/film/posters";
import { cardAt, cast, layRing, type Scene } from "@/components/council/council-page/film/ring";
import { cameraShot, cardShot, hazeShot, HIT, LENGTH, tierShot } from "@/components/council/council-page/film/scene";
import type { Person } from "@/components/council/council-page/types";
import { useScrollLock } from "@/lib/core/scrollLock";

/** How long the posters take to reach their places, in milliseconds. */
const LAND = 1350;
/** How long to wait for posters before starting without the slow ones. */
const PATIENCE = 2000;
/** Skipped earlier than this there is hardly anything on screen yet, so the scene just fades. */
const BEGUN = 600;

/**
 * The opening of the council page: its own posters and nothing else, on the
 * cover's plain crimson. They come up out of the distance and hang in the air,
 * some close enough to be cut off by the screen, some far and pale; they swirl
 * into a ring and the title lands inside it; the ring stops on the Secretary,
 * the upper council steps forward, and everyone flies to their real place on
 * the page. The shots are in scene.ts, the shapes in ring.ts.
 *
 * Only `transform` and `opacity` move, through the Web Animations API, so the
 * graphics chip does the work and a phone stays smooth. A tap, a scroll or a
 * key skips it. It is decoration: the page itself is complete underneath.
 */
export default function CouncilFilm({ people, title, onLand, onDone }: { people: Person[]; title: string[]; onLand: () => void; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const actors = useMemo(() => cast(people), [people]);
  const face = (p: Person) => (p.tier === "leadership" ? p.image : smallPoster(p.image));
  // The leaders ask for the same copy as their posters on the page, so each is fetched once.
  const copies = (p: Person) => (p.tier === "leadership" ? smallerCopies(p.image, POSTER_SIZES) : {});
  actors.forEach((p) => {
    const { srcSet, sizes } = copies(p);
    preload(face(p), { as: "image", imageSrcSet: srcSet, imageSizes: sizes });
  });
  const calls = useRef({ onLand, onDone });
  useLayoutEffect(() => {
    calls.current = { onLand, onDone };
  });
  useScrollLock(true);

  useLayoutEffect(() => {
    // No posters: straight to the page.
    if (!actors.length) {
      calls.current.onLand();
      calls.current.onDone();
      return;
    }
    setScene(layRing(actors, window.innerWidth, window.innerHeight, (what) => document.querySelector<HTMLElement>(what === "title" ? "[data-film-title]" : `[data-film="${what.id}"]`)?.offsetWidth ?? 0));
  }, [actors]);

  useEffect(() => {
    const el = root.current;
    if (!el || !scene) return;
    let state: "waiting" | "playing" | "landing" | "over" = "waiting";
    let began = 0;
    let timer = 0;
    let running: Animation[] = [];
    const play = (node: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      const a = node.animate(frames, { fill: "both", ...options });
      running.push(a);
      return a;
    };
    const find = (name: string) => el.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
    const camera = find("camera");
    const words = find("title");
    const tiers = scene.tiers.map((t, i) => {
      const node = find(`tier-${i}`);
      return { t, node, cards: Array.from(node.children) as HTMLElement[] };
    });

    const finish = () => {
      if (state === "over") return;
      state = "over";
      calls.current.onDone();
    };

    const start = () => {
      if (state !== "waiting") return;
      state = "playing";
      began = performance.now();
      play(camera, cameraShot(scene), { duration: LENGTH });
      tiers.forEach(({ t, node, cards }) => {
        play(node, tierShot(t), { duration: LENGTH });
        cards.forEach((c, j) => {
          play(c, cardShot(t, t.cards[j], j, cards.length), { duration: LENGTH });
          play(c.firstElementChild!, hazeShot(t.cards[j]), { duration: LENGTH });
        });
      });
      // The title drops in from in front of the screen, and the ring gives a little under it.
      const rest = scene.title;
      play(words, [{ transform: `scale(${rest * 3})`, opacity: 0 }, { opacity: 1, offset: 0.55 }, { transform: `scale(${rest})`, opacity: 1 }], { duration: 420, delay: HIT, easing: "cubic-bezier(0.4, 0, 0.7, 0.8)" });
      play(find("shake"), [0, 8, -4, 2, 0].map((y) => ({ transform: `translate3d(0, ${y}px, 0)` })), { duration: 380, delay: HIT + 400, easing: "ease-out" });
      timer = window.setTimeout(land, LENGTH - 250);
    };

    const land = () => {
      if (state === "landing" || state === "over") return;
      window.clearTimeout(timer);
      const begun = state === "playing" && performance.now() - began > BEGUN;
      state = "landing";
      calls.current.onLand();
      if (!begun) {
        play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-out" }).finished.then(finish, () => {});
        return;
      }

      // Everything leaves from exactly where it is now, so a skip is as smooth as the full scene.
      const now = (n: Element) => {
        const s = getComputedStyle(n);
        return { transform: s.transform === "none" ? "translate3d(0, 0, 0)" : s.transform, opacity: s.opacity };
      };
      const before = running;
      running = [];
      const ease = "cubic-bezier(0.62, 0, 0.13, 1)";
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const moves: [Element, Keyframe[], KeyframeAnimationOptions][] = [
        [camera, [{ transform: now(camera).transform }, { transform: "translate3d(0, 0, 0)" }], { duration: LAND, easing: ease }],
        [find("skip"), [{ opacity: 1 }, { opacity: 0 }], { duration: 250 }],
      ];
      const place = document.querySelector<HTMLElement>("[data-film-title]")?.getBoundingClientRect();
      if (place) {
        const from = words.parentElement!.getBoundingClientRect();
        moves.push([words, [now(words), { transform: `translate3d(${place.left - from.left}px, ${place.top - from.top}px, 0)`, opacity: 1 }], { duration: LAND, easing: ease }]);
      }
      tiers.forEach(({ t, node, cards }) => {
        moves.push([node, [{ transform: now(node).transform }, { transform: "translate3d(0, 0, 0)" }], { duration: LAND, easing: ease }]);
        cards.forEach((c, j) => {
          const card = t.cards[j];
          const box = document.querySelector<HTMLElement>(`[data-film="${card.p.id}"]`)?.getBoundingClientRect();
          // Places further down the page are off the screen: fly that way and out of sight.
          const x = box ? Math.max(-cx * 1.8, Math.min(cx * 1.8, box.left + box.width / 2 - cx)) : 0;
          const y = box ? Math.min(window.innerHeight * 1.35, box.top + box.height / 2 - cy) : window.innerHeight * 1.35;
          const size = box ? box.width / card.base : card.scale;
          moves.push([c, [{ transform: now(c).transform }, { transform: `translate3d(${x}px, ${y}px, 0) scale(${size})` }], { duration: LAND, easing: ease }]);
          moves.push([c.firstElementChild!, [{ opacity: now(c.firstElementChild!).opacity }, { opacity: 1 }], { duration: 300 }]);
        });
      });
      const ends = moves.map(([node, frames, options]) => play(node, frames, options).finished);
      before.forEach((a) => a.cancel());
      Promise.all(ends).then(finish, () => {});
    };

    const skip = () => land();
    const onKey = (e: KeyboardEvent) => ["Escape", "Enter", " ", "ArrowDown", "PageDown", "Tab"].includes(e.key) && land();
    window.addEventListener("wheel", skip, { passive: true });
    window.addEventListener("touchmove", skip, { passive: true });
    window.addEventListener("resize", skip);
    window.addEventListener("keydown", onKey);
    el.addEventListener("click", skip);

    const ready = Promise.all(Array.from(el.querySelectorAll("img")).map((f) => f.decode().catch(() => {})));
    let alive = true;
    Promise.race([ready, new Promise((r) => setTimeout(r, PATIENCE))]).then(() => alive && start());

    return () => {
      alive = false;
      window.clearTimeout(timer);
      running.forEach((a) => a.cancel());
      window.removeEventListener("wheel", skip);
      window.removeEventListener("touchmove", skip);
      window.removeEventListener("resize", skip);
      window.removeEventListener("keydown", onKey);
      el.removeEventListener("click", skip);
    };
  }, [scene]);

  useRootClass("kz-film-on");

  const solid = "absolute left-1/2 top-1/2 h-0 w-0 will-change-transform [transform-style:preserve-3d]";
  return (
    <div ref={root} data-live={scene ? "" : undefined} className="kz-film kz-font fixed inset-0 z-[60] overflow-hidden text-[#f5e9cf]">
      <div aria-hidden data-part="shake" className="absolute inset-0 [perspective:1100px] lg:[perspective:1500px]">
        <div className="relative h-full w-full [transform-style:preserve-3d]">
          {/* The title stands inside the ring: posters pass in front of it and behind it. */}
          <div className="absolute inset-0 grid place-items-center lg:-top-[8svh] [transform-style:preserve-3d]">
            <div className="[transform-style:preserve-3d]">
              <p data-part="title" className="kz-display kz-offset kz-film-title whitespace-nowrap text-left opacity-0 will-change-transform">
                <CoverTitle lines={title} />
              </p>
            </div>
          </div>
          <div data-part="camera" className={solid}>
            {scene?.tiers.map((t, i) => (
              <div key={i} data-part={`tier-${i}`} className={solid}>
                {t.cards.map(({ p, base, leader, angle }) => (
                  <div
                    key={p.id}
                    className="absolute will-change-transform [transform-style:preserve-3d]"
                    style={{ width: base, height: base * 1.25, left: -base / 2, top: (-base * 1.25) / 2, transform: cardAt({ angle, scale: 0.001 }) }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={face(p)} {...copies(p)} alt="" className={`absolute inset-0 h-full w-full object-cover [backface-visibility:hidden] ${leader ? "rounded-[14px] shadow-[0_26px_44px_-20px_rgba(20,4,8,0.75)]" : "rounded-[9px]"}`} />
                    {/* From behind, across the ring: the same poster, pale with distance. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={smallPoster(p.image)} alt="" className="absolute inset-0 h-full w-full rounded-[9px] object-cover opacity-35 [backface-visibility:hidden] [transform:rotateY(180deg)]" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <button type="button" data-part="skip" className="kz-focus absolute bottom-3 right-5 inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#1c130c] px-3.5 text-[0.98rem] font-semibold text-[#f5e9cf] hover:text-[#f6b51e] sm:bottom-5 sm:right-8 md:right-12">
        Skip <SkipForward size={18} aria-hidden />
      </button>
    </div>
  );
}
