/**
 * The tracks a student can take. Full stack has a desk of its own; every other track shares one:
 * the same dashboard, Learn, Practice and Hiring, filled from its own courses. Ids are stored: add
 * freely, never rename or remove.
 */
export const TRACK_IDS = [
  "full_stack",
  "data_science",
  "ai_ml",
  "fundamentals",
  "dsa",
  "hft",
] as const;
export type TrackId = (typeof TRACK_IDS)[number];

/** The tracks on the shared desk, in the order menus show them. */
export const DESK_TRACK_IDS = ["dsa", "fundamentals", "data_science", "ai_ml", "hft"] as const;
export type DeskTrackId = (typeof DESK_TRACK_IDS)[number];

/** The page of each track's dashboard, as the site and the API both link to it. */
export const TRACK_PATHS: Record<TrackId, string> = {
  full_stack: "/dashboard/",
  data_science: "/data/",
  ai_ml: "/ai/",
  fundamentals: "/fundamentals/",
  dsa: "/dsa/",
  hft: "/hft/",
};

export const isTrackId = (value: unknown): value is TrackId =>
  typeof value === "string" && (TRACK_IDS as readonly string[]).includes(value);
export const isDeskTrack = (value: unknown): value is DeskTrackId =>
  typeof value === "string" && (DESK_TRACK_IDS as readonly string[]).includes(value);

export type TrackInfo = {
  label: string;
  /** For buttons and tight places. */
  short: string;
  description: string;
};

export const TRACKS: Record<TrackId, TrackInfo> = {
  full_stack: {
    label: "Full stack development",
    short: "Full stack",
    description:
      "Web apps end to end: HTML, CSS, JavaScript, a framework, a server and a database.",
  },
  dsa: {
    label: "Data structures and algorithms",
    short: "DSA",
    description: "Every structure and pattern coding rounds ask, with sheets by role and company.",
  },
  fundamentals: {
    label: "Computer science fundamentals",
    short: "Fundamentals",
    description: "Operating systems, OOP, networks, databases and system design, for interviews.",
  },
  data_science: {
    label: "Data science and analytics",
    short: "Data",
    description:
      "Excel, SQL, Power BI, Python, statistics and prediction: answer real questions with data.",
  },
  ai_ml: {
    label: "AI and machine learning",
    short: "AI & ML",
    description: "From Python and maths to deep learning, NLP, LLM apps, agents and MLOps.",
  },
  hft: {
    label: "High-frequency trading",
    short: "HFT",
    description: "Markets, probability, quant research, modern C++ and low-latency systems.",
  },
};
