import { JOIN_URL } from "@/components/kz/header/constants";

export type Step = {
  title: string;
  text: string;
  cta: string;
  href: string;
  external: boolean;
  /** The stamp's printed face. */
  ground: string;
  ink: string;
  offset: string;
  /** How the stamp sits on the wall, in degrees. */
  tilt: number;
};

export const STEPS: Step[] = [
  { title: "Say hi", text: "Fill the two-minute form and get added to the house WhatsApp groups.", cta: "Join the community", href: JOIN_URL, external: true, ground: "#f6b51e", ink: "#1c130c", offset: "#e2387a", tilt: -2 },
  { title: "Show up", text: "Find a meetup in your city: chai, treks and long conversations.", cta: "Find a meetup", href: "/meetups", external: false, ground: "#c8102e", ink: "#f5e9cf", offset: "#1c130c", tilt: 1.5 },
  { title: "Jump in", text: "Catch a guest session, enter Aarohan, or help run the next event.", cta: "See events", href: "/events", external: false, ground: "#0f5e48", ink: "#f5e9cf", offset: "#c8102e", tilt: -1 },
];

/** Where this browser remembers which steps were taken, and when. */
export const TAKEN_KEY = "kz-three-steps";
