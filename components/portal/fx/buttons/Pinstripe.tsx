import { cutCorners } from '../shared';

/** Painted inner pinstripe that every signboard button carries. */
export function Pinstripe() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-[3px] border border-current opacity-25"
      style={{ clipPath: cutCorners(7) }}
    />
  );
}
