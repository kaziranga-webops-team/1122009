import { NextResponse } from "next/server";

/**
 * Server only. Public pages and feeds are made ahead and remade every few
 * minutes. When the database does not answer during a remake, the error must
 * reach Next.js: it then keeps showing the last good copy and tries again.
 * Turning the error into an empty list here would save an empty page over the
 * good one, for every visitor.
 *
 * Only while the site is being built is there no earlier copy to keep, and one
 * slow answer should not stop a deploy, so then the part starts empty and
 * fills in at the first remake.
 */
const building = process.env.NEXT_PHASE === "phase-production-build";

export async function keepLastGood<T>(read: Promise<T>, whileBuilding: T): Promise<T> {
  try {
    return await read;
  } catch (e) {
    if (!building) throw e;
    console.error("[content] left empty in this build:", e);
    return whileBuilding;
  }
}

/** A public feed: the rows as JSON, keeping the last good copy when they can't be read. */
export function feed<T>(read: () => Promise<T[]>) {
  return async () => NextResponse.json(await keepLastGood(read(), []));
}
