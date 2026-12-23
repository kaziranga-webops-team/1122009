/** The poster small enough for the ring: a sixth of the data, and light on a phone's memory. */
export const smallPoster = (url: string) => url.replace(/(\/(?:upload|fetch)\/[^/]*\bw_)\d+/, "$1360");
