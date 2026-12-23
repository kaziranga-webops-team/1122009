import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import FestivalBand from "@/components/achievers/FestivalBand";
import WaitingPlaces from "@/components/achievers/WaitingPlaces";
import { byFestival, type Win } from "@/lib/achievers/achievers";

const GREEN = "#0f4a39";
const CREAM = "#f5e9cf";

/**
 * Achievers: the members who won at the festivals, in large photos. One calm
 * band per festival, green and cream in turn. Until the first winner is added
 * in the portal, the places wait for them (WaitingPlaces).
 */
export default function AchieversPage({ wins }: { wins: Win[] }) {
  const festivals = byFestival(wins);
  const last = festivals.length % 2 === 1 || festivals.length === 0 ? GREEN : CREAM;

  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main>
        <div className="mx-auto max-w-[90rem] px-5 pb-8 pt-[calc(var(--kz-header-h)+2rem)] sm:px-8 md:px-12 md:pb-10 md:pt-[calc(var(--kz-header-h)+3rem)]">
          <h1 className="kz-display text-[clamp(2.6rem,5vw,4.25rem)]">Achievers</h1>
          <p className="kz-lead mt-3 max-w-2xl text-[#5e4a35]">People from Kaziranga who won at the festivals.</p>
          {festivals.length > 1 && (
            <nav aria-label="Festivals" className="mt-4 flex flex-wrap gap-x-7">
              {festivals.map((f) => (
                <a key={f.festival} href={`#${f.festival.toLowerCase()}`} className="kz-focus inline-flex min-h-11 items-center text-[1.08rem]">
                  <span className="border-b-2 border-[#c8102e] pb-0.5">{f.festival}</span>
                </a>
              ))}
            </nav>
          )}
        </div>
        {festivals.length === 0 ? <WaitingPlaces /> : festivals.map((f, i) => <FestivalBand key={f.festival} data={f} green={i % 2 === 0} first={i === 0} />)}
      </main>
      <KzFooter under={last} />
    </div>
  );
}
