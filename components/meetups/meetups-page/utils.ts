/** "Uttar Pradesh" -> "uttar-pradesh", for ?state= links people can read. */
export const slug = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
