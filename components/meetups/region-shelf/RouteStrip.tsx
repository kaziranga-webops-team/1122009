"use client";

/**
 * The house's meetup numbers: four figures in ink on the page's own paper,
 * between two thin rules. Kept plain on purpose; the region pictures under it
 * bring the colour.
 */
export default function RouteStrip({ stats, loading }: { stats: { meetups: number; cities: number; states: number; regions: number }; loading: boolean }) {
  const facts = [
    { n: stats.meetups, label: stats.meetups === 1 ? "Meetup" : "Meetups" },
    { n: stats.cities, label: stats.cities === 1 ? "City" : "Cities" },
    { n: stats.states, label: stats.states === 1 ? "State" : "States" },
    { n: stats.regions, label: stats.regions === 1 ? "Region" : "Regions" },
  ];
  return (
    <dl className="mt-9 grid grid-cols-4 border-y border-[#1c130c]/20 py-5 sm:mt-11 sm:py-7">
      {facts.map((f) => (
        <div key={f.label} className="flex flex-col-reverse gap-1.5 sm:flex-row-reverse sm:items-baseline sm:justify-end sm:gap-3">
          <dt className="text-[0.95rem] leading-none text-[#5e4a35] sm:text-[1.1rem]">{f.label}</dt>
          <dd className="kz-display text-[clamp(2rem,4.4vw,3.4rem)] leading-none tabular-nums text-[#1c130c]">{loading ? "—" : f.n}</dd>
        </div>
      ))}
    </dl>
  );
}
