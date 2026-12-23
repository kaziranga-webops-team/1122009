import { cn } from '@/lib/core/utils';
import { KZ } from '@/components/portal/patterns/palette';

/**
 * You, in the top bar and on your account page: a plain rounded square with your
 * photo, or your first letter on house green. No rings, frame or dot around
 * it. Give it a size with `className` (h-9 w-9); the letter scales with it.
 * The portal has no round buttons: its shape is the squircle of the tab bar.
 */
export function ProfileIcon({ src, name, className }: { src?: string; name: string; className?: string }) {
  return (
    <span className={cn('kz-profile-icon block shrink-0 overflow-hidden rounded-[28%]', className)}>
      {src ? (
        <img
          src={src}
          alt=""
          // Google profile photos can refuse requests that carry the page address.
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="kz-profile-letter grid h-full w-full place-items-center font-bold leading-none"
          style={{ background: KZ.forest, color: KZ.cream }}
        >
          {name.trim().charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}
