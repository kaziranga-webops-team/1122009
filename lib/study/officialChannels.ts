// ─────────────────────────────────────────────────────────────────────────────
// IIT Madras's own YouTube channels for the BS programmes, shown in the IITM
// corner. Confirmed by the house as official; each also says on its YouTube
// page that it is IIT Madras's (and links to study.iitm.ac.in where it has a
// description). Add a programme's channel here when it starts one.
// ─────────────────────────────────────────────────────────────────────────────

export interface OfficialChannel {
  url: string;
  /** Who it is for, in a few words. */
  programme: string;
}

export const OFFICIAL_CHANNELS: OfficialChannel[] = [
  { url: "https://www.youtube.com/@IITMadrasBSDegreeProgramme", programme: "BS in Data Science and Applications" },
  { url: "https://www.youtube.com/@bsinelectronicssystems", programme: "BS in Electronic Systems" },
  { url: "https://www.youtube.com/@IITM-BS-Management", programme: "BS in Management and Data Science" },
  { url: "https://www.youtube.com/@IITM-BS-Aerospace", programme: "BS in Aeronautics and Space Technology" },
  { url: "https://www.youtube.com/@iitmbsinsider", programme: "Student life, faculty and alumni stories" },
  { url: "https://www.youtube.com/@paradox_iitmadras", programme: "Paradox, the BS degree's annual fest" },
];
