import { brief, type Brief } from "../brief.js";
import type { BuiltRound } from "../kit.js";

/**
 * Round families: one kind of interview round, told for several invented companies. The skill is
 * the same, and the people, the data and the limits differ, so a second try isn't a memory test.
 */
export type Firm = {
  id: string;
  co: string;
  does: string;
  /** What it deals in, one and many. */
  item: string;
  items: string;
  /** Who it serves, one and many. */
  who: string;
  whos: string;
  /** A small number of its own, for limits and prices. */
  n: number;
};

const FIRMS: Firm[] = (
  [
    ["sabzi", "Sabzi Cart", "delivers vegetables", "order", "orders", "shopper", "shoppers", 3],
    ["arogya", "Arogya Desk", "books doctor's visits", "visit", "visits", "patient", "patients", 4],
    ["kheti", "KhetiFin", "lends money to small farms", "loan", "loans", "farmer", "farmers", 5],
    [
      "track",
      "TrackMitra",
      "helps people on trains",
      "ticket",
      "tickets",
      "traveller",
      "travellers",
      6,
    ],
    [
      "pathshala",
      "Pathshala Plus",
      "runs evening classes",
      "class",
      "classes",
      "student",
      "students",
      7,
    ],
    [
      "surya",
      "SuryaGrid",
      "looks after rooftop solar panels",
      "panel",
      "panels",
      "home owner",
      "home owners",
      8,
    ],
    ["hostel", "HostelHub", "rents out student rooms", "room", "rooms", "tenant", "tenants", 9],
    ["chitra", "Chitra Now", "streams regional films", "film", "films", "viewer", "viewers", 3],
    ["pedal", "PedalPur", "rents out bicycles", "ride", "rides", "rider", "riders", 4],
    ["kaam", "KaamKhoj", "matches people with jobs", "job", "jobs", "applicant", "applicants", 5],
    [
      "bharosa",
      "BharosaCover",
      "insures phones and laptops",
      "claim",
      "claims",
      "customer",
      "customers",
      6,
    ],
    [
      "jal",
      "JalSeva",
      "delivers drinking water",
      "delivery",
      "deliveries",
      "household",
      "households",
      7,
    ],
    ["kitab", "KitabGhar", "sells second-hand books", "book", "books", "reader", "readers", 8],
    ["atithi", "AtithiStay", "books small hotels", "booking", "bookings", "guest", "guests", 9],
    ["dak", "DakTez", "carries parcels", "parcel", "parcels", "sender", "senders", 3],
    ["dhaaga", "Dhaaga Studio", "sells handmade clothes", "shirt", "shirts", "buyer", "buyers", 4],
    ["surtaal", "SurTaal", "teaches music online", "lesson", "lessons", "learner", "learners", 5],
    [
      "nutbolt",
      "NutBolt Works",
      "makes machine parts",
      "part",
      "parts",
      "engineer",
      "engineers",
      6,
    ],
    ["dum", "DumDaar", "runs gyms", "workout", "workouts", "member", "members", 7],
    [
      "dawai",
      "DawaiDoor",
      "delivers medicines",
      "prescription",
      "prescriptions",
      "customer",
      "customers",
      8,
    ],
    ["gullak", "Gullak Pay", "runs savings accounts", "payment", "payments", "saver", "savers", 9],
    ["khabar", "Khabar Lane", "writes local news", "article", "articles", "reader", "readers", 3],
    ["yatri", "Yatri Path", "plans holidays", "trip", "trips", "traveller", "travellers", 4],
    [
      "tiffin",
      "TiffinTime",
      "brings lunch to offices",
      "lunch",
      "lunches",
      "office worker",
      "office workers",
      5,
    ],
    ["patang", "PatangPlay", "makes phone games", "match", "matches", "player", "players", 6],
    [
      "saathi",
      "Saathi Trust",
      "supports village schools",
      "donation",
      "donations",
      "donor",
      "donors",
      7,
    ],
    [
      "bijli",
      "BijliBill",
      "explains electricity bills",
      "bill",
      "bills",
      "customer",
      "customers",
      8,
    ],
    [
      "fasal",
      "FasalCheck",
      "spots crop disease from photos",
      "photo",
      "photos",
      "farmer",
      "farmers",
      9,
    ],
  ] as const
).map(([id, co, does, item, items, who, whos, n]) => ({ id, co, does, item, items, who, whos, n }));

export const firm = (id: string): Firm => {
  const found = FIRMS.find((entry) => entry.id === id);
  if (!found) throw new Error(`No firm called ${id}`);
  return found;
};

/** "an order", "a visit". */
export const a = (word: string) => `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;
export const cap = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

type Shared = "id" | "company" | "role" | "difficulty" | "minutes" | "skills";

/** Tells one kind of round for several firms. */
export const family = (
  about: Pick<Brief, "role" | "difficulty" | "minutes" | "skills"> & { id: string; firms: string },
  tell: (f: Firm) => Omit<Brief, Shared>,
): BuiltRound[] =>
  about.firms.split(" ").map((id) => {
    const f = firm(id);
    const { firms: _, ...rest } = about;
    return brief({ ...rest, ...tell(f), id: `sim-${about.id}-${f.id}`, company: f.co });
  });
