"use client";

import SomethingBroke from "@/components/shared/SomethingBroke";

/** Any page that fails while opening shows this instead of a blank screen. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <SomethingBroke error={error} retry={retry} />;
}
