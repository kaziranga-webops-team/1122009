import Photo from "@/components/kaziranga/Photo";
import ShareForest from "@/components/kaziranga/ShareForest";
import { BAND, HALF, LAND, Notes, WRAP } from "@/components/kaziranga/parts";
import { HELP, HISTORY, NAME_STORIES, PEOPLE, RANGES, THREATS } from "@/lib/kaziranga/forest";
import { PHOTOS } from "@/lib/kaziranga/photos";

export function TheName() {
  return (
    <section className="bg-[#f6b51e]">
      <div className={`${WRAP} ${BAND}`}>
        <h2 className="kz-h2">Where the name comes from</h2>
        <p className="kz-lead mt-4 max-w-2xl">Nobody is certain. These are the stories people tell.</p>
        <div className="mt-8 grid items-center gap-x-16 gap-y-10 md:mt-10 lg:grid-cols-2">
          <Photo photo={PHOTOS.dusk} sizes={HALF} />
          <Notes items={NAME_STORIES} />
        </div>
      </div>
    </section>
  );
}

export function HowItWasSaved() {
  return (
    <section id="history" className={`${LAND} ${WRAP} ${BAND} grid gap-x-20 gap-y-10 lg:grid-cols-2`}>
      <div>
        <h2 className="kz-h2">How it was saved</h2>
        <div className="kz-lead mt-6 max-w-[38rem] space-y-4 text-[#3d2f20]">
          <p>In 1904 Mary Curzon came to see the famous rhinos of Kaziranga. She found only hoof marks, and not one rhino.</p>
          <p>
            Balaram Hazarika, an Assamese tracker, is said to have shown her around and told her how badly the animals needed protecting. She asked her husband, the
            Viceroy of India, to act. A year later the forest was reserved.
          </p>
        </div>
        <div className="mt-8">
          <Photo photo={PHOTOS.calf} sizes={HALF} crop="aspect-[3/2]" />
        </div>
      </div>
      <ol className="self-start border-t-2 border-[#1c130c]">
        {HISTORY.map((h) => (
          <li key={h.year} className="grid grid-cols-[5.5rem_1fr] items-baseline gap-4 border-b border-[#1c130c]/20 py-3.5 sm:grid-cols-[7.5rem_1fr]">
            <span className="kz-serif text-[1.7rem] leading-none text-[#c8102e] sm:text-[2.1rem]">{h.year}</span>
            <span className="text-[1.06rem] leading-snug">{h.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function PeopleAndStories() {
  return (
    <section className="bg-[#ebdcb8]">
      <div className={`${WRAP} ${BAND}`}>
        <h2 className="kz-h2">People, songs and films</h2>
        <Notes items={PEOPLE} className="mt-8 text-[#3d2f20] sm:grid-cols-2 md:mt-10" />
      </div>
    </section>
  );
}

export function ProtectIt() {
  return (
    <section id="protect" className={`${LAND} bg-[#c8102e] text-white`}>
      <div className={`${WRAP} ${BAND}`}>
        <h2 className="kz-h2">It still needs protecting</h2>
        <p className="kz-lead mt-4 max-w-2xl">The rhinos came back because people looked after them for over a hundred years. The dangers have not gone.</p>
        <Notes items={THREATS} rule="border-white/50" className="mt-8 sm:grid-cols-2 md:mt-10 lg:grid-cols-4" />
        <h3 className="kz-serif mt-14 text-[clamp(1.9rem,3vw,2.6rem)] md:mt-20">What you can do</h3>
        <Notes items={HELP} rule="border-[#f6b51e]" className="mt-6 sm:grid-cols-2 lg:grid-cols-4" />
        <div className="mt-10">
          <ShareForest />
        </div>
      </div>
    </section>
  );
}

export function Visit() {
  return (
    <section id="visit" className={`${LAND} bg-[#0f4a39] text-[#f5e9cf]`}>
      <div className={`${WRAP} ${BAND} grid items-center gap-x-14 gap-y-8 lg:grid-cols-2`}>
        <div>
          <h2 className="kz-h2">If you go</h2>
          <div className="kz-lead mt-6 max-w-[38rem] space-y-4">
            <p>
              You see the park from a jeep or an elephant, with a guide. Walking inside is not allowed, to keep people and animals apart. There are watchtowers at Sohola,
              Mihimukh, Kathpara, Foliamari and Harmoti.
            </p>
            <p>The park is run as five ranges: {RANGES}.</p>
            <p>It closes for the monsoon and usually reopens around October. The dates change every year, so check with the forest department before you book anything.</p>
          </div>
        </div>
        <Photo photo={PHOTOS.jeep} sizes={HALF} crop="aspect-[3/2]" dark />
      </div>
    </section>
  );
}
