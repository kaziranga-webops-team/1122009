"use client";

import { SIZE, SRC, SRC_PHONE } from "./constants";
import { useRangoliPowder } from "./useRangoliPowder";

/*
 * The powder rangoli behind the hero postcard, and what a hand does to it.
 *
 * It turns slowly (one revolution every two minutes). Move the pointer over
 * it, or tap it on a phone, and the powder under the hand breaks into grains
 * that scatter away from it, swept the way the hand was moving. They can fly
 * well past the rangoli itself, over most of the hero: flying grains are
 * drawn on a layer that covers the whole hero section, not inside the
 * rangoli's square. They lie where they land for HOLD_MS, then each grain
 * flies back to its own place over RETURN_MS and the rangoli is whole again.
 * A hand on the postcard, or on a button, does not touch the powder.
 *
 * The powder behaves like powder: a touch flicks grains up off the floor
 * (on screen they rise and drop back), gravity brings them down, they bounce
 * a little and skid to a stop by friction. Every grain is one pixel, a third
 * of them a little see-through, so a sweep reads as a fine spray.
 *
 * At rest this is a plain <img>: it paints before any script runs and costs
 * nothing. The first touch turns the picture into grains: a <canvas> in the
 * rangoli's place shows the picture with holes where grains have left, and
 * the hero-wide layer shows the grains. When the last grain is home, the
 * image comes back and the loop stops. Under reduced motion nothing scatters.
 */

export default function RangoliLayer() {
  const { spinRef, turnRef, imgRef, canvasRef } = useRangoliPowder();

  return (
    <div
      ref={spinRef}
      aria-hidden="true"
      // The page's one continuous motion; it stops for anyone who asks for
      // reduced motion (.kz-spin, app/styles/site/kz.css).
      className="kz-spin pointer-events-none absolute left-1/2 top-1/2 w-[108%] -translate-x-1/2 -translate-y-1/2"
      style={{ ["--d" as string]: "120s" }}
    >
      <div ref={turnRef} className="kz-burst-in relative">
        {/* <picture>, not srcset: the powder is cut from the image by its own pixels, which srcset would rescale. */}
        <picture>
          <source media="(max-width: 640px)" srcSet={SRC_PHONE} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={imgRef} src={SRC} alt="" width={SIZE} height={SIZE} decoding="async" fetchPriority="low" className="block h-auto w-full" />
        </picture>
        <canvas ref={canvasRef} width={SIZE} height={SIZE} className="absolute inset-0 h-full w-full opacity-0" />
      </div>
    </div>
  );
}
