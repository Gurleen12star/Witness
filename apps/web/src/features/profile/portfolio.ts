import type { ProfileView } from "@witness/content";
import { readNote, writeNote } from "@/lib/notebook";

/** One line of a CV: a project, a school, a job or something won. */
export type Entry = {
  id: string;
  title: string;
  /** Where: the college, the company, what it was built with. */
  place: string;
  when: string;
  link: string;
  text: string;
};
export const PARTS = ["projects", "experience", "education", "wins"] as const;
export type PartId = (typeof PARTS)[number];
export const COVERS = ["ember", "river", "forest", "dusk", "graphite"] as const;
export type CoverId = (typeof COVERS)[number];

/** What a student writes about themself, beyond their account: kept with their notebook. */
export type Portfolio = {
  headline: string;
  photo: string;
  cover: CoverId;
  linkedin: string;
  site: string;
  skills: string[];
} & Record<PartId, Entry[]>;

const KEY = "witness-portfolio";
export const LIMITS = {
  headline: 90,
  skill: 32,
  skills: 30,
  title: 90,
  place: 90,
  when: 40,
  text: 400,
  entries: 12,
};
export const EMPTY: Portfolio = {
  headline: "",
  photo: "",
  cover: "ember",
  linkedin: "",
  site: "",
  skills: [],
  projects: [],
  experience: [],
  education: [],
  wins: [],
};

const text = (value: unknown, most = 500) =>
  typeof value === "string" ? value.slice(0, most) : "";
/** A web address a page may link to, or nothing: never a script. */
export function linkOf(value: string): string | null {
  const wanted = value.trim();
  if (!wanted) return null;
  try {
    const url = new URL(/^[a-z]+:/i.test(wanted) ? wanted : `https://${wanted}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}
export const hostOf = (href: string) => new URL(href).hostname.replace(/^www\./, "");

/** A link as people read it: without https:// and the last slash. */
export const shortLink = (href: string) =>
  href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

export function readPortfolio(raw: string | null): Portfolio {
  try {
    const kept = JSON.parse(raw ?? "null") as Record<string, unknown> | null;
    if (!kept || typeof kept !== "object") return EMPTY;
    const entries = (value: unknown): Entry[] =>
      (Array.isArray(value) ? (value as Record<string, unknown>[]) : [])
        .filter((entry) => entry && typeof entry === "object" && text(entry["title"]))
        .slice(0, LIMITS.entries)
        .map((entry, i) => ({
          id: text(entry["id"]) || `e${String(i)}`,
          title: text(entry["title"], LIMITS.title),
          place: text(entry["place"], LIMITS.place),
          when: text(entry["when"], LIMITS.when),
          link: text(entry["link"], 300),
          text: text(entry["text"], LIMITS.text),
        }));
    const photo = text(kept["photo"], 120_000);
    return {
      headline: text(kept["headline"], LIMITS.headline),
      photo: /^data:image\/(jpeg|webp|png);base64,/.test(photo) ? photo : "",
      cover: COVERS.find((cover) => cover === kept["cover"]) ?? "ember",
      linkedin: text(kept["linkedin"], 300),
      site: text(kept["site"], 300),
      skills: (Array.isArray(kept["skills"]) ? kept["skills"] : [])
        .map((skill) => text(skill, LIMITS.skill))
        .filter(Boolean)
        .slice(0, LIMITS.skills),
      projects: entries(kept["projects"]),
      experience: entries(kept["experience"]),
      education: entries(kept["education"]),
      wins: entries(kept["wins"]),
    };
  } catch {
    return EMPTY;
  }
}
export const loadPortfolio = () => readPortfolio(readNote(KEY));
export const keepPortfolio = (portfolio: Portfolio) => writeNote(KEY, JSON.stringify(portfolio));

/** What makes a profile complete, and what's still open, the most useful first. */
export function stepsLeft(profile: ProfileView, portfolio: Portfolio) {
  const steps = [
    {
      id: "about",
      label: "Say who you are in two sentences",
      done: Boolean(profile.details.about),
    },
    { id: "skills", label: "Name three skills", done: portfolio.skills.length >= 3 },
    { id: "projects", label: "Add a project", done: portfolio.projects.length > 0 },
    {
      id: "education",
      label: "Add your college or school",
      done: Boolean(profile.details.college) || portfolio.education.length > 0,
    },
    { id: "headline", label: "Write a headline", done: Boolean(portfolio.headline) },
    {
      id: "links",
      label: "Link your GitHub or LinkedIn",
      done: Boolean(profile.details.github || portfolio.linkedin),
    },
    { id: "photo", label: "Add a photo", done: Boolean(portfolio.photo) },
  ];
  return { steps, share: steps.filter((step) => step.done).length / steps.length };
}

/** A picture from the student's device as a small square, so it fits into the notebook. */
export async function squarePhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose a picture, such as a JPG or PNG.");
  const picture = await createImageBitmap(file).catch(() => null);
  if (!picture) throw new Error("This picture couldn't be opened. Try a JPG or PNG.");
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 320;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't work with pictures.");
  // A little above the middle: faces are rarely at the bottom.
  context.drawImage(
    picture,
    (picture.width - side) / 2,
    (picture.height - side) * 0.35,
    side,
    side,
    0,
    0,
    320,
    320,
  );
  picture.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
