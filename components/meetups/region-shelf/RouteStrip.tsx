"use client";

/**
 * The house's numbers as four stops on a railway line: a pair of rails with
 * sleepers, a station marker on the track, and the station's board under it.
 * Four facts and nothing else (Miller); the same four on every screen size.
 */
export default function RouteStrip({ stats, loading }: { stats: { meetups: number; cities: number; states: number; regions: number }; loading: boolean }) {
  const stops = [
    { n: stats.meetups, en: "Meetups", hi: "मिलन" },
    { n: stats.cities, en: "Cities", hi: "शहर" },
    { n: stats.states, en: "States", hi: "राज्य" },
    { n: stats.regions, en: "Regions", hi: "क्षेत्र" },
  ];
  return (
    <div className="relative mt-10 sm:mt-12">
      {/* the line: two rails and their sleepers, all one CSS background */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[9px] h-[14px]"
        style={{
          backgroundImage:
            "linear-gradient(#1c130c,#1c130c), linear-gradient(#1c130c,#1c130c), repeating-linear-gradient(90deg, #9c5d14 0 4px, transparent 4px 13px)",
          backgroundSize: "100% 2px, 100% 2px, 100% 100%",
          backgroundPosition: "0 2px, 0 10px, 0 0",
          backgroundRepeat: "no-repeat",
        }}
      />
      <dl className="relative grid grid-cols-4 gap-2 sm:gap-6">
        {stops.map((s) => (
          <div key={s.en} className="flex flex-col items-center text-center">
            {/* station marker on the track */}
            <span aria-hidden="true" className="h-8 w-8 rounded-full border-[3px] border-[#1c130c] bg-[#f6b51e] ring-4 ring-[#f5e9cf]" />
            <span aria-hidden="true" className="h-3 w-[3px] bg-[#1c130c]" />
            {/* the station board */}
            <div className="flex w-full max-w-[11rem] flex-col-reverse rounded-[4px] border-2 border-[#1c130c] bg-[#f6c453] px-1.5 pb-2 pt-1.5 sm:px-3">
              <dt>
                <span lang="hi" className="block text-[0.72rem] leading-tight text-[#1c130c]/75 sm:text-[0.85rem]">
                  {s.hi}
                </span>
                <span className="kz-label block text-[0.58rem] tracking-[0.1em] text-[#1c130c] sm:text-[0.72rem]">{s.en}</span>
              </dt>
              <dd className="kz-display text-[clamp(1.6rem,6vw,3rem)] leading-none tabular-nums text-[#1c130c]">{loading ? "—" : s.n}</dd>
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}
