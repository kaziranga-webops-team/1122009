"use client";

import UnderlineTabs from "@/components/study/UnderlineTabs";
import type { Level } from "@/lib/study/subjects";

/** The three levels of the degree, in order, as plain tabs (see UnderlineTabs). */
export default function LevelPicker({
  levels,
  value,
  onChange,
  id = "level",
}: {
  levels: readonly Level[];
  value: Level;
  onChange: (level: Level) => void;
  id?: string;
}) {
  return <UnderlineTabs id={id} label="Level" options={levels.map((l) => ({ value: l, label: l }))} value={value} onChange={onChange} />;
}
