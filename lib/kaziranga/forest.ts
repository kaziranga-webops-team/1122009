/*
 * What the Kaziranga page says. The facts are from Wikipedia's articles on the
 * park, its history and each bird, reworded, checked on CHECKED_ON; the river
 * dolphin and the bird routes are from UNESCO. Two things differ from Wikipedia
 * on purpose: the rhino count is the 2022 census (the article still has an
 * older one), and the tiger reserve year notes that UNESCO says 2007.
 * A count is only given with its year; leave out one whose year is not known.
 */

import { PHOTOS, type ForestPhoto } from "./photos";

export const CHECKED_ON = "26 December 2026";

export const SOURCES = {
  park: "https://en.wikipedia.org/wiki/Kaziranga_National_Park",
  history: "https://en.wikipedia.org/wiki/History_of_Kaziranga_National_Park",
  unesco: "https://whc.unesco.org/en/list/337/",
  rhinoCount: "https://www.deccanherald.com/india/kazirangas-latest-census-pegs-rhino-population-at-2613-up-by-200-from-2018-1095819.html",
  season: "https://www.outlooktraveller.com/experiences/nature/guide-to-kaziranga-national-park-in-assam",
  licence: "https://creativecommons.org/licenses/by-sa/4.0/",
};

export const FACTS: { label: string; value: string }[] = [
  { label: "Where", value: "Assam, on the south bank of the Brahmaputra, across Golaghat, Nagaon, Sonitpur and Biswanath districts" },
  { label: "Size", value: "About 378 sq km, roughly 40 km long and 13 km wide" },
  { label: "Protected since", value: "1905, as a proposed reserve forest" },
  { label: "National park since", value: "1974, the first in Assam" },
  { label: "World Heritage Site since", value: "1985" },
  { label: "Looked after by", value: "The Assam forest department, from Bokakhat" },
];

/** The rest of the "Big Five"; the rhino has a place of its own. */
export const BIG_FIVE: { name: string; text: string; photo: ForestPhoto }[] = [
  { name: "Bengal tiger", text: "Kaziranga is one of the few places outside Africa where several kinds of big cat breed in the wild. It became a tiger reserve in 2006.", photo: PHOTOS.tiger },
  { name: "Asian elephant", text: "Large herds move between the park's grassland and the Karbi Anglong hills to the south.", photo: PHOTOS.elephants },
  { name: "Wild water buffalo", text: "The largest population anywhere: more than half of all the wild water buffaloes in the world.", photo: PHOTOS.buffalo },
  { name: "Eastern swamp deer", text: "The world's largest population of this deer lives here, on the wet grassland.", photo: PHOTOS.deer },
];

export const YEAR: { when: string; text: string; photo: ForestPhoto }[] = [
  { when: "Monsoon", text: "From June to September the Brahmaputra rises over its banks. A big flood covers 70 to 80% of the park for five to ten days, and the animals walk to high ground or south to the hills.", photo: PHOTOS.sambar },
  { when: "Winter", text: "The shallow lakes dry and short grass grows in their beds. In December and January the forest staff burn the tall, dry grass in a controlled way. New shoots come up, and the herds come to graze.", photo: PHOTOS.fire },
  { when: "Summer", text: "The new grass turns coarse and the days get hot, so animals stay close to the lakes and streams that hold water all year. Then the rain returns.", photo: PHOTOS.wetland },
];

/** From a 1986 satellite survey; the shares add up to 99 because each is rounded. */
export const COVER: { name: string; share: number; colour: string; ink: string }[] = [
  { name: "Tall grass", share: 41, colour: "#0f5e48", ink: "#f5e9cf" },
  { name: "Open jungle", share: 29, colour: "#0a3b2f", ink: "#f5e9cf" },
  { name: "Short grass", share: 11, colour: "#96b4a5", ink: "#1c130c" },
  { name: "Rivers and lakes", share: 8, colour: "#2343b8", ink: "#f5e9cf" },
  { name: "Sand", share: 6, colour: "#f6b51e", ink: "#1c130c" },
  { name: "Swamp", share: 4, colour: "#9c5d14", ink: "#f5e9cf" },
];

export const HISTORY: { year: string; text: string }[] = [
  { year: "1905", text: "On 1 June, 232 sq km is set aside as the Kaziranga Proposed Reserve Forest." },
  { year: "1908", text: "It formally becomes a reserve forest." },
  { year: "1916", text: "It is made a game sanctuary." },
  { year: "1938", text: "Kaziranga opens to visitors." },
  { year: "1950", text: "It is renamed a wildlife sanctuary, because “game” suggested hunting." },
  { year: "1954", text: "Assam passes a law with heavy penalties for killing a rhino." },
  { year: "1974", text: "On 11 February it becomes a national park, the first in Assam." },
  { year: "1985", text: "UNESCO names it a World Heritage Site." },
  { year: "2006", text: "It is declared a tiger reserve. UNESCO's page gives the year as 2007." },
];

export const NAME_STORIES: { title: string; text: string }[] = [
  { title: "Two people in love", text: "Rawnga, a girl from a village nearby, and Kazi, a young man from Karbi Anglong, fell in love. Their families refused the match. The two walked into the forest and were never seen again, and it took their names." },
  { title: "Land of the red deer", text: "In the Karbi language, kazi means goat and rangai means red. Together they could mean the land of red goats, which is to say deer." },
  { title: "A king's good meal", text: "In the seventeenth century the Ahom king Pratap Singha asked where his very tasty fish had come from. The answer was Kaziranga, so the name is at least that old." },
];

/** What makes each bird worth knowing, from its own Wikipedia article. */
export const BIRDS: { name: string; text: string; photo: ForestPhoto }[] = [
  { name: "Greater adjutant", text: "A huge, bare-headed stork. Only three groups still breed anywhere in the world, and one of them is in Assam.", photo: PHOTOS.adjutant },
  { name: "Stork-billed kingfisher", text: "A large kingfisher with a heavy red bill. It lives by streams and ponds with trees, and stays all year.", photo: PHOTOS.kingfisher },
  { name: "Bar-headed goose", text: "It breeds beside mountain lakes in Central Asia, then crosses the Himalayas, famously high, to spend winter in the plains.", photo: PHOTOS.goose },
  { name: "Slender-billed vulture", text: "Critically Endangered. In 2021, fewer than 870 adults were thought to be left in the world.", photo: PHOTOS.vulture },
  { name: "Asian barred owlet", text: "Only 22 to 25 cm long, and still one of the bigger pygmy owls. It eats mostly insects.", photo: PHOTOS.owlet },
  { name: "Pallas's fish eagle", text: "An Endangered sea eagle that lives far from the sea. Some fly in from Central Asia for the winter.", photo: PHOTOS.pallas },
  { name: "Spot-billed pelican", text: "A grey pelican of large lakes, named after the spots along its upper bill.", photo: PHOTOS.pelican },
  { name: "Grey-headed fish eagle", text: "It perches in trees beside rivers and lakes, and lives mostly on fish.", photo: PHOTOS.eagle },
];

export const OTHER_LIFE: { label: string; value: string }[] = [
  { label: "Smaller cats", value: "Leopard, jungle cat, fishing cat and leopard cat" },
  { label: "Apes and monkeys", value: "Nine of the 14 primates found in India, among them the hoolock gibbon, the country's only ape" },
  { label: "In the water", value: "Otters, 42 kinds of fish, and the endangered Ganges river dolphin in some of the old river lakes" },
  { label: "Snakes", value: "Reticulated python and rock python, two of the largest in the world, and the king cobra, the longest venomous one" },
  { label: "Turtles and lizards", value: "Fifteen kinds of turtle, including the Assam roofed turtle, and two kinds of monitor lizard" },
  { label: "Hard to spot", value: "Sloth bear, pangolin, hispid hare, hog badger and a flying squirrel" },
];

export const FOREST_KINDS: { title: string; text: string }[] = [
  { title: "Flooded grassland", text: "Tall elephant grass on soil the river lays down each year. This is where rhinos hide and feed." },
  { title: "Grassland with trees", text: "Open grass dotted with single trees that can stand in water for days." },
  { title: "Mixed deciduous forest", text: "Moist forest where many of the trees drop their leaves in the dry months." },
  { title: "Semi-evergreen forest", text: "Thick and green nearly all year, with elephant apple, wild cinnamon and fig trees. Gibbons and hornbills need these trees." },
];

export const PEOPLE: { title: string; text: string }[] = [
  { title: "Work from the park", text: "People from the villages around the park work as guards, guides, drivers and builders. Some families host visitors at home, and local shops sell cloth woven by hand nearby." },
  { title: "The orchid park", text: "At Durgapur village, the Kaziranga National Orchid and Biodiversity Park grows more than 500 kinds of orchid and 46 kinds of bamboo." },
  { title: "On film", text: "Robin Banerjee, a doctor who took up filming, made a documentary called Kaziranga. It was shown on television in Berlin in 1961 and made the park known around the world." },
  { title: "In songs and books", text: "Bhupen Hazarika sang about Kaziranga. Arup Dutta's children's book Kaziranga Trail, about rhino poaching, won the Shankar's Award." },
];

export const THREATS: { title: string; text: string }[] = [
  { title: "Poaching", text: "Poachers killed 567 rhinos for their horns between 1980 and 2005. Guard camps, patrols and, since 2013, drones have brought the losses down." },
  { title: "Floods and erosion", text: "Floods feed the grassland, but the worst ones drown animals: 540 died in 2012. The river has also cut away about 51 sq km of the park." },
  { title: "The highway", text: "A national highway runs along the southern edge, across the path animals take to the hills. Marked corridors help them cross." },
  { title: "Dirty water", text: "Pesticides from tea gardens and waste from the refinery at Numaligarh can wash into the park's water." },
];

/** The house's own advice, not Wikipedia's. */
export const HELP: { title: string; text: string }[] = [
  { title: "Tell someone", text: "Most people know the rhino but not the flood, the birds or the guards. Send this page to a friend." },
  { title: "Never buy wild", text: "No horn, ivory, skin, feathers or wild pets. Poaching goes on only while somebody pays for it." },
  { title: "Drive slowly past", text: "On the highway beside the park, keep to the speed limit, above all at night and during floods, when animals are crossing." },
  { title: "Visit with care", text: "Go with a registered guide, keep your voice low, stay in the vehicle and bring your rubbish back with you." },
];

export const RANGES = "Central (Kohora), Western (Bagori), Eastern (Agaratoli), Burapahar and Northern (Biswanath)";
