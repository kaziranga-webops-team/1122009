import Photo from "@/components/kaziranga/Photo";
import PhotoRail from "@/components/kaziranga/PhotoRail";
import { BAND, Facts, LAND, WRAP } from "@/components/kaziranga/parts";
import { BIG_FIVE, BIRDS, OTHER_LIFE } from "@/lib/kaziranga/forest";
import { PHOTOS } from "@/lib/kaziranga/photos";

export function BigFive() {
  return (
    <section id="big-five" className={`${LAND} bg-[#0f4a39] text-[#f5e9cf]`}>
      <div className={`${WRAP} ${BAND}`}>
        <h2 className="kz-h2">The Big Five of Kaziranga</h2>
        <div className="mt-8 grid items-center gap-x-14 gap-y-6 md:mt-12 lg:grid-cols-[1.35fr_1fr]">
          <Photo photo={PHOTOS.rhino} frame="woven" sizes="(min-width: 1024px) 55vw, 92vw" dark />
          <div>
            <h3 className="kz-serif text-[clamp(1.9rem,3vw,2.6rem)]">Greater one-horned rhino</h3>
            <p className="kz-display mt-3 text-[clamp(4rem,9vw,8rem)] text-[#f6b51e]">2,613</p>
            <p className="kz-lead mt-2 max-w-md">rhinos counted in the park in March 2022, 200 more than in 2018. It is the largest population in the world.</p>
          </div>
        </div>
        <div className="mt-12 md:mt-16">
          <PhotoRail label="The rest of the Big Five" items={BIG_FIVE} />
        </div>
      </div>
    </section>
  );
}

export function OtherLife() {
  return (
    <section className={`${WRAP} ${BAND} grid gap-10 lg:grid-cols-2 lg:gap-20`}>
      <div>
        <h2 className="kz-h2">Everyone else who lives here</h2>
        <p className="kz-lead mt-6 max-w-[38rem] text-[#3d2f20]">
          The Big Five get the attention, but a forest is held together by its smaller animals too. Thirty-five kinds of mammals breed here in good numbers, and several
          are found in very few other places.
        </p>
      </div>
      <Facts items={OTHER_LIFE} />
    </section>
  );
}

export function Birds() {
  return (
    <section id="birds" className={`${LAND} bg-[#2343b8] text-[#f5e9cf]`}>
      <div className={`${WRAP} ${BAND}`}>
        <h2 className="kz-h2">A sky full of birds</h2>
        <div className="kz-lead mt-6 grid gap-x-16 gap-y-4 md:grid-cols-2">
          <p>
            Two great migration routes meet at Kaziranga. Every winter, storks, ducks and geese fly in from Central Asia to feed on its shallow lakes, joining the
            pelicans, hornbills, kingfishers and eagles. BirdLife International lists the park as an Important Bird Area.
          </p>
          <p>
            The tall grass hides some of the rarest. The Bengal florican, a bird that lives on open grassland, had fewer than 1,000 left in the world in 2017. If
            Kaziranga&apos;s grass goes, birds like it have almost nowhere else to go.
          </p>
        </div>
        <div className="mt-10 md:mt-14">
          <PhotoRail label="Birds of Kaziranga" items={BIRDS} />
        </div>
        <div className="mt-12 max-w-[46rem] border-t-2 border-[#f6b51e] pt-5 md:mt-16">
          <h3 className="kz-serif text-[1.7rem]">What happened to the vultures</h3>
          <p className="kz-lead mt-2">
            Kaziranga once had seven kinds of vulture. They almost vanished, most likely from eating dead cattle that had been treated with a painkiller called
            diclofenac. Only three kinds are left, the slender-billed vulture above among them.
          </p>
        </div>
      </div>
    </section>
  );
}
