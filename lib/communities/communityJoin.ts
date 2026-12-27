// ─────────────────────────────────────────────────────────────────────────────
// "Join community": the questions, shared by the form (browser) and the API
// route that checks the answers and writes them to the Google Sheet.
//
// One form for every community, with every question of the house's
// "Kaziranga House Community Registration" Google Form. The community whose
// page it was opened from is already ticked; members can tick more. Each
// group of interest questions is optional. The sheet columns keep the Google
// Form's titles and order, so website joins and form responses read the same.
// ─────────────────────────────────────────────────────────────────────────────
import { REGIONS } from "@/lib/portal/regions";

export type JoinFieldType = "text" | "url" | "radio" | "checkboxes" | "scale";

export interface JoinField {
  id: string;
  /** what the member sees */
  label: string;
  /** the sheet column, as the Google Form titles it */
  column: string;
  type: JoinFieldType;
  required?: boolean;
  options?: string[];
  placeholder?: string;
  /** for a scale: the words at each end */
  ends?: [string, string];
}

/** Name in the Google Form's community list, so the sheet matches it. */
export const FORM_COMMUNITY_NAME: Record<string, string> = {
  "avatar-esports": "Avatar eSports",
  "binary-minds": "Binary Minds (Technicals)",
  parakram: "Parakram (Defence Community)",
  "kaziranga-forum": "The Kazi Forum (Debate)",
  rangmanch: "Rangmanch (Dance & Music)",
  "snap-sphere": "Snap Sphere (Photography)",
  "divine-quest": "Divine Quest (Spiritual)",
  "kazi-street": "The Kazi Street (Finance, Management and Entrepreneurship)",
  srijan: "Srijan (Art & Craft)",
  thunder: "Thunder (Electronics and Robotics)",
  "grandmasters-guild": "The Grandmasters Guild (Chess)",
  codest: "Codest (Cybersecurity)",
  anveshan: "Anveshan (Science and Research)",
  abhivyakti: "Abhivyakti (Literature and Theatrics)",
  "operation-decode": "Operation Decode (Trivia and Quiz)",
};

/** The form's region list (the house's regions, without "Other"). */
export const JOIN_REGIONS = REGIONS.filter((r) => r !== "Other");

/**
 * The Google Form's interest questions, grouped by the community they are
 * for. All are shown to everyone; answer the ones that fit.
 */
export const INTEREST_GROUPS: { slug: string; title: string }[] = [
  { slug: "avatar-esports", title: "Esports" },
  { slug: "grandmasters-guild", title: "Chess" },
  { slug: "binary-minds", title: "Technicals" },
  { slug: "kaziranga-forum", title: "Debate & public speaking" },
  { slug: "rangmanch", title: "Music & culture" },
  { slug: "snap-sphere", title: "Photography" },
];

export const COMMUNITY_QUESTIONS: Record<string, JoinField[]> = {
  "avatar-esports": [
    { id: "ffRank", label: "Free Fire current rank", column: "Free Fire Current Rank", type: "text" },
    { id: "ffId", label: "Free Fire player ID", column: "Free Fire Player ID", type: "text" },
    { id: "bgmiRank", label: "BGMI current rank", column: "BGMI Current Rank", type: "text" },
    { id: "bgmiId", label: "BGMI player ID", column: "BGMI Player ID", type: "text" },
    {
      id: "gameExperience",
      label: "How long have you played Free Fire or BGMI?",
      column: "Free Fire/BGMI Playing Experience",
      type: "radio",
      options: ["Less than 1 year", "1-3 years", "3+ years"],
    },
  ],
  "grandmasters-guild": [
    { id: "chessCom", label: "Chess.com username", column: "Chess.com Username", type: "text" },
    { id: "lichess", label: "Lichess username", column: "Lichess Username", type: "text" },
    { id: "chessRating", label: "Approximate rating", column: "Chess Approximate Rating", type: "text", placeholder: "e.g. 1200" },
  ],
  "binary-minds": [
    { id: "languages", label: "Programming languages you know", column: "Programming Languages Known (Technicals)", type: "text", placeholder: "Python, C++, JavaScript…" },
    { id: "github", label: "GitHub profile", column: "GitHub Profile Link", type: "url", placeholder: "https://github.com/…" },
  ],
  "kaziranga-forum": [
    { id: "debatedBefore", label: "Have you taken part in debates before?", column: "Have you participated in debates before? (Debate & Public Speaking)", type: "radio", options: ["Yes", "No"] },
    {
      id: "speakingConfidence",
      label: "How confident are you speaking in public?",
      column: "Rate your confidence in public speaking (1-10)",
      type: "scale",
      options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
      ends: ["Underconfident", "Very confident"],
    },
  ],
  rangmanch: [
    {
      id: "musicInterest",
      label: "What do you want to do?",
      column: "Area of Interest (Music & Cultural Club)",
      type: "checkboxes",
      options: ["Singing", "Instrumental Music", "Dance", "Theatre"],
    },
  ],
  "snap-sphere": [
    { id: "photoExperience", label: "Your photography experience", column: "Photography Experience (Photography Club)", type: "radio", options: ["Beginner", "Intermediate", "Advanced"] },
    { id: "portfolio", label: "Portfolio or Instagram", column: "Portfolio/Instagram Link (Photography Club)", type: "url", placeholder: "https://instagram.com/…" },
  ],
};

/** Every interest question, in form order. */
export const ALL_QUESTIONS: JoinField[] = INTEREST_GROUPS.flatMap((g) => COMMUNITY_QUESTIONS[g.slug] ?? []);

export const DECLARATIONS = [
  "I confirm that I am a current member of Kaziranga House and all information provided in this form is accurate to the best of my knowledge.",
  "I understand that these communities are exclusively intended for members of Kaziranga House. If I am found to belong to another house or have provided false information, my registration and membership may be revoked without prior notice.",
  "I also agree to uphold the values of Kaziranga House and contribute positively to the growth of its communities.",
];

/** Every sheet column, in the Google Form's order. */
export const SHEET_COLUMNS = [
  "Timestamp",
  "Email",
  "Full Name",
  "Region",
  "Phone Number (WhatsApp preferably)",
  "Which community would you like to join?",
  ...ALL_QUESTIONS.map((f) => f.column),
  "DECLARATION",
  "Source",
];

export interface JoinAnswers {
  /** the communities to join (slugs); at least one */
  communities: string[];
  name: string;
  region: string;
  phone: string;
  /** community-specific answers by field id; checkboxes as string[] */
  extra: Record<string, string | string[]>;
  declarations: boolean[];
}

/** Ten digits, an optional +91 or 0 in front; spaces and dashes are fine. */
export function cleanPhone(v: string): string {
  const digits = v.replace(/\D/g, "");
  const ten = digits.length > 10 && (digits.startsWith("91") || digits.startsWith("0")) ? digits.slice(-10) : digits;
  return /^[6-9]\d{9}$/.test(ten) ? ten : "";
}

/** What is wrong with the answers, by field, in words that say what to do. */
export function checkAnswers(a: JoinAnswers): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!a.communities.length || a.communities.some((c) => !FORM_COMMUNITY_NAME[c])) errors.communities = "Pick at least one community.";
  if (a.name.trim().length < 2) errors.name = "Enter your full name.";
  if (!JOIN_REGIONS.includes(a.region as (typeof JOIN_REGIONS)[number])) errors.region = "Pick your region.";
  if (!cleanPhone(a.phone)) errors.phone = "Enter a 10-digit mobile number.";
  for (const f of ALL_QUESTIONS) {
    const v = a.extra[f.id];
    const s = Array.isArray(v) ? v.join("") : (v ?? "").trim();
    if (f.required && !s) errors[f.id] = "Please answer this.";
    if (f.type === "url" && s && !/^https?:\/\/\S+\.\S+/i.test(s)) errors[f.id] = "Paste the full link, starting with https://";
    if (f.options && s) {
      const picked = Array.isArray(v) ? v : [v as string];
      if (picked.some((p) => !f.options!.includes(p))) errors[f.id] = "Pick one of the options.";
    }
  }
  if (DECLARATIONS.some((_, i) => !a.declarations[i])) errors.declarations = "Tick all three to join.";
  return errors;
}
