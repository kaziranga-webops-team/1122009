/*
 * The Kaziranga page's photos: all from Wikimedia Commons, all taken in the
 * park, resized into public/images/kaziranga/. The licences ask for the
 * photographer and licence to be shown, so Photo.tsx prints both.
 */

export interface ForestPhoto {
  /** public/images/kaziranga/<file>-<width>.webp */
  file: string;
  widths: number[];
  /** Of the largest copy, so the page keeps its place while pictures load. */
  size: [number, number];
  alt: string;
  by: string;
  licence: string;
  /** The file's name on Wikimedia Commons, where the licence is stated. */
  commons: string;
}

const SA4 = "CC BY-SA 4.0";
const TWO = [640, 1200];

export const PHOTOS = {
  flood: { file: "flood-rhino", widths: [640, 1000, 1800], size: [1800, 1200], alt: "A one-horned rhino standing on a grassy strip of high ground with floodwater all around it", by: "Diganta Talukdar", licence: SA4, commons: "Beauty of Kaziranga National Park.jpg" },
  rhino: { file: "rhino", widths: TWO, size: [1200, 729], alt: "A one-horned rhino walking towards the camera along a forest track", by: "Joydeep Chakraborty", licence: SA4, commons: "An Indian rhinoceros (Rhinoceros unicornis), also known as the greater one-horned rhinoceros, at Kaziranga National Park, Assam, India 2.jpg" },
  tiger: { file: "tiger", widths: TWO, size: [1200, 750], alt: "A tiger lying on open grass at the edge of thick forest", by: "Sagar", licence: "CC BY 2.0", commons: "Tiger. King. (39942477145).jpg" },
  elephants: { file: "elephants", widths: TWO, size: [1200, 675], alt: "A herd of wild elephants walking through green grassland", by: "Thapalens", licence: SA4, commons: "Herd of wild Asian elephants in the grasslands of Kaziranga.jpg" },
  buffalo: { file: "buffalo", widths: TWO, size: [1200, 800], alt: "Wild water buffaloes with their calves on a river bank, reflected in the water", by: "NejibAhmed", licence: SA4, commons: "Asiatic buffalo.jpg" },
  deer: { file: "swamp-deer", widths: TWO, size: [1200, 900], alt: "A swamp deer stag with branching antlers crossing dry grass, a white egret at its feet", by: "Rohit Naniwadekar", licence: SA4, commons: "Swamp Deer IMG 4768 02.jpg" },
  sambar: { file: "sambar-flood", widths: TWO, size: [1200, 800], alt: "Five sambar deer standing in floodwater turned gold by the sun", by: "Dhrubazaanphotography", licence: SA4, commons: "Sambar Deer during Flood at Kaziranga National Park, North East India.jpg" },
  fire: { file: "grass-fire", widths: TWO, size: [1200, 800], alt: "A line of fire and dark smoke in dry grass behind two trees", by: "gnozef", licence: "CC BY 2.0", commons: "Kazi fire.jpg" },
  wetland: { file: "wetland", widths: TWO, size: [1200, 900], alt: "Flooded grassland beside a track, with two tall trees", by: "Peter Andersen", licence: "CC BY 2.5", commons: "Assam 042.jpg" },
  eagle: { file: "fish-eagle", widths: TWO, size: [1200, 758], alt: "A grey-headed fish eagle", by: "SVKMBFLY", licence: SA4, commons: "Grey-headed fish eagle (Icthyophaga ichthyaetus) DSC2025.jpg" },
  jeep: { file: "jeep", widths: TWO, size: [1200, 900], alt: "An open green safari jeep on a dirt track through tall grass", by: "PP Yoonus", licence: SA4, commons: "Visitor at Kaziranga National Park.jpg" },
  calf: { file: "rhino-calf", widths: TWO, size: [1200, 800], alt: "A mother rhino grazing on burnt grassland with her small calf beside her", by: "Stephenekka", licence: SA4, commons: "A rhinoceros and its calf at Kaziranga National Park (2015).jpg" },
  dusk: { file: "dusk", widths: TWO, size: [1200, 799], alt: "The sun setting behind dark hills and a thin line of river", by: "Darshana Darshu", licence: SA4, commons: "Blissful dusk at kaziranga.jpg" },
  adjutant: { file: "adjutant", widths: TWO, size: [1200, 800], alt: "A greater adjutant, a tall bare-headed stork, standing in shallow water", by: "Tisha Mukherjee", licence: SA4, commons: "Greater Adjutant by Tisha Mukherjee 02.jpg" },
  pelican: { file: "pelican", widths: TWO, size: [1200, 800], alt: "Two spot-billed pelicans swimming side by side", by: "Tisha Mukherjee", licence: SA4, commons: "Spot-billed Pelican by Tisha Mukherjee 01.jpg" },
  vulture: { file: "vulture", widths: TWO, size: [1200, 800], alt: "A slender-billed vulture sitting on its nest of sticks", by: "Tisha Mukherjee", licence: SA4, commons: "Slender-billed Vulture by Tisha Mukherjee 03.jpg" },
  pallas: { file: "pallas-eagle", widths: TWO, size: [1200, 835], alt: "A Pallas's fish eagle flying against a clear sky", by: "Savithri Singh", licence: SA4, commons: "Pallas's Fish-Eagle AMSM4975.jpg" },
  kingfisher: { file: "kingfisher", widths: TWO, size: [1200, 800], alt: "A stork-billed kingfisher with a blue back and heavy red bill on a branch", by: "Tisha Mukherjee", licence: SA4, commons: "Stork-billed Kingfisher by Tisha Mukherjee 07.jpg" },
  goose: { file: "goose", widths: TWO, size: [1200, 800], alt: "A bar-headed goose walking on wet mud", by: "Tisha Mukherjee", licence: SA4, commons: "Bar-headed Goose in Kaziranga National Park March 2025 by Tisha Mukherjee 02.jpg" },
  owlet: { file: "owlet", widths: TWO, size: [1200, 800], alt: "An Asian barred owlet on a branch, looking straight at the camera", by: "Tisha Mukherjee", licence: SA4, commons: "Asian Barred Owlet in Kaziranga National Park March 2025 by Tisha Mukherjee 01.jpg" },
  beel: { file: "beel", widths: TWO, size: [1200, 800], alt: "A shallow lake partly covered by floating water hyacinth, with trees along the far bank", by: "Joli", licence: SA4, commons: "A wetland in Kaziranga National Park, Assam.jpg" },
} satisfies Record<string, ForestPhoto>;
