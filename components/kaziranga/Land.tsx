import Photo from "@/components/kaziranga/Photo";
import { BAND, HALF, LAND, Notes, WRAP } from "@/components/kaziranga/parts";
import { COVER, FOREST_KINDS, YEAR } from "@/lib/kaziranga/forest";
import { PHOTOS } from "@/lib/kaziranga/photos";

export function RiverYear() {
  return (
    <section id="river" className={`${LAND} ${WRAP} ${BAND}`}>
      <h2 className="kz-h2">The river runs the year</h2>
      <p className="kz-lead mt-4 max-w-2xl text-[#3d2f20]">
        About 2,220 mm of rain falls here each year, most of it in the monsoon. The flood is hard on the animals, but the grassland would not exist without it.
      </p>
      <ol className="mt-8 grid gap-x-8 gap-y-10 md:mt-12 md:grid-cols-3">
        {YEAR.map((y) => (
          <li key={y.when}>
            <Photo photo={y.photo} sizes="(min-width: 768px) 30vw, 92vw" crop="aspect-[3/2]" />
            <h3 className="kz-serif mt-3 text-[1.7rem]">{y.when}</h3>
            <p className="kz-body mt-1.5 text-[#3d2f20]">{y.text}</p>
          </li>
        ))}
      </ol>
      <p className="kz-body mt-10 max-w-2xl text-[#3d2f20]">
        Raised islands called <i>chapories</i> give animals somewhere to stand when the water comes. Some are natural, and the Indian Army helped build many more.
      </p>
    </section>
  );
}

export function GrassAndTrees() {
  return (
    <section id="forest" className={`${LAND} bg-[#ebdcb8]`}>
      <div className={`${WRAP} ${BAND}`}>
        <h2 className="kz-h2">Grass, trees and water</h2>
        <p className="kz-lead mt-4 max-w-2xl text-[#3d2f20]">More than half of Kaziranga is grassland. This is how the land was covered in a 1986 satellite survey.</p>
        <ul className="mt-8 flex flex-col gap-[3px] md:h-32 md:flex-row">
          {COVER.map((c) => (
            <li
              key={c.name}
              className="flex min-w-0 items-center justify-between gap-3 px-3 py-2 md:flex-col md:items-start md:justify-end md:py-3"
              style={{ background: c.colour, color: c.ink, flexGrow: c.share, flexBasis: 0 }}
            >
              <span className="text-[0.95rem] leading-tight md:order-2">{c.name}</span>
              <span className="kz-serif text-[1.4rem] leading-none md:text-[1.7rem]">{c.share}%</span>
            </li>
          ))}
        </ul>
        <Notes items={FOREST_KINDS} className="mt-12 text-[#3d2f20] sm:grid-cols-2 lg:grid-cols-4" />
        <div className="mt-12 grid items-center gap-x-14 gap-y-6 md:mt-16 lg:grid-cols-2">
          <Photo photo={PHOTOS.beel} sizes={HALF} />
          <div>
            <h3 className="kz-serif text-[1.7rem]">The plant that chokes the lakes</h3>
            <p className="kz-lead mt-2 max-w-[38rem] text-[#3d2f20]">
              The green mat on this lake is water hyacinth. It does not belong here, and it spreads until it covers the water. The yearly flood washes it out, one more
              reason the park needs its river. Another invader, a mimosa that poisons grazing animals, was cleared by the staff in 2005 with help from the Wildlife Trust
              of India.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
