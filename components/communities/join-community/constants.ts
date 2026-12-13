import { Users } from "lucide-react";
import type { ShownCommunity } from "@/lib/portal/communityPages";

/** Stands in for a community when the form opens from the communities page: pick any. */
export const HOUSE: ShownCommunity = {
  slug: "",
  name: "Kaziranga House",
  focus: "Pick the communities you want",
  line: "",
  group: "ideas",
  Icon: Users,
  bg: "#c8102e",
  ink: "#f5e9cf",
};

/** The form in three short steps. */
export const STEPS = [
  { title: "You", heading: "About you", line: "Filled in from your profile. Check it, then pick your communities." },
  { title: "Interests", heading: "Your interests", line: "Answer the parts that fit you. Fill in every part for the communities you picked." },
  { title: "Confirm", heading: "Check and send", line: "One last look, then agree to the house's terms." },
];

export const inputCls =
  "h-12 w-full rounded-[12px] border border-[#1c130c]/20 bg-white px-4 text-[1rem] text-[#1c130c] outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-[#5e4a35]/60 focus:border-[#1c130c] focus:shadow-[0_0_0_3px_var(--ring)]";
