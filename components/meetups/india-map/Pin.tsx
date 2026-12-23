import { CREAM, INK } from "@/components/meetups/india-map/constants";

/** The red map pin. A count replaces the dot when it stands for several meetups. */
export default function Pin({
  size,
  count,
  active,
  lifted,
  pulse,
}: {
  size: number;
  count: number;
  active: boolean;
  lifted: boolean;
  pulse: boolean;
}) {
  const h = size * (32 / 24);
  return (
    <span className="relative block" style={{ width: size, height: h }}>
      {/* The newest meetup in the house pulses three times as the map
          arrives, so it has a "now" — then rests: nothing moves for ever. */}
      {pulse && (
        <span className="absolute bottom-0 left-1/2 h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#c8102e] opacity-60 motion-safe:animate-[ping_1.2s_cubic-bezier(0,0,0.2,1)_3_forwards]" />
      )}
      <span
        className={`absolute bottom-0 left-1/2 h-1.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#1c130c]/30 blur-[1px] transition-all duration-300 ${
          lifted ? "w-4 opacity-60" : "w-3 opacity-100"
        }`}
      />
      <svg
        viewBox="0 0 24 32"
        width={size}
        height={h}
        className={`relative block origin-bottom drop-shadow-[0_2px_2px_rgba(28,19,12,0.25)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:scale-110 group-focus-visible:-translate-y-1 group-focus-visible:scale-110 ${
          lifted ? "-translate-y-1 scale-110" : ""
        }`}
      >
        <path
          d="M12 31.2s10.4-10 10.4-18.6a10.4 10.4 0 1 0-20.8 0C1.6 21.2 12 31.2 12 31.2z"
          fill={active ? INK : "#c8102e"}
          stroke="#fff"
          strokeWidth={1.8}
          className="transition-[fill] duration-200"
        />
        {count > 1 ? (
          <text x="12" y="16.6" textAnchor="middle" fontSize={count > 9 ? 9.5 : 11} fontWeight={800} fill="#fff" fontFamily="var(--font-mukta), sans-serif">
            {count}
          </text>
        ) : (
          <circle cx="12" cy="12.6" r="3.8" fill={CREAM} />
        )}
      </svg>
      <span className="pointer-events-none absolute inset-0 rounded-full ring-[#1c130c] group-focus-visible:ring-2" />
    </span>
  );
}
