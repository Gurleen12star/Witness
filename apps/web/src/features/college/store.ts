import type { RawExperiment } from "@witness/content/college";
import { readNote, writeNote } from "@/lib/notebook";

/** A lab sheet or manual the student gave Witness, as its experiments. */
export type SavedSheet = {
  id: string;
  name: string;
  at: string;
  text: string;
  raw: RawExperiment[];
};
/** What the student wrote for one experiment. */
export type LabWork = {
  aim?: string;
  theory?: string;
  steps?: string;
  result?: string;
  language?: string;
  code?: string;
  /** How many of the samples the program gets right, when there are any. */
  passed?: number;
  of?: number;
  done?: string[];
};

const read = <T>(key: string, empty: T): T => {
  try {
    const value: unknown = JSON.parse(readNote(key) ?? "null");
    return value && typeof value === "object" ? (value as T) : empty;
  } catch {
    return empty;
  }
};

const SHEETS = "witness-college-sheets";
const MOST_SHEETS = 6;
export const loadSheets = (): SavedSheet[] => {
  const list = read<SavedSheet[]>(SHEETS, []);
  return Array.isArray(list) ? list : [];
};
export function keepSheet(sheet: SavedSheet) {
  const rest = loadSheets().filter((entry) => entry.id !== sheet.id);
  // Long manuals keep their experiments, not the whole text twice.
  writeNote(
    SHEETS,
    JSON.stringify([{ ...sheet, text: sheet.text.slice(0, 3000) }, ...rest].slice(0, MOST_SHEETS)),
  );
}
export const dropSheet = (id: string) =>
  writeNote(SHEETS, JSON.stringify(loadSheets().filter((entry) => entry.id !== id)));

const workKey = (lab: string) => `witness-college-lab-${lab}`.slice(0, 90);
export const loadWork = (lab: string): LabWork => read<LabWork>(workKey(lab), {});
export const keepWork = (lab: string, work: LabWork) =>
  writeNote(workKey(lab), JSON.stringify(work));

export type VivaScore = {
  title: string;
  kind: "project" | "lab";
  mode: "practice" | "real";
  score: number;
  at: string;
};
const VIVAS = "witness-college-vivas";
export const loadVivas = (): VivaScore[] => {
  const list = read<VivaScore[]>(VIVAS, []);
  return Array.isArray(list) ? list : [];
};
export const keepViva = (score: VivaScore) =>
  writeNote(VIVAS, JSON.stringify([score, ...loadVivas()].slice(0, 40)));

/* ------------------------------------------------------------------ Projects, in this browser */

export type Project = { id: string; name: string; at: string; files: Record<string, string> };
export type ProjectCard = Omit<Project, "files"> & { count: number };

const DB = "witness-projects";
const STORE = "projects";
/** Kept for this visit too, for browsers and previews without a database. */
const here = new Map<string, Project>();

function open(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
async function ask<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    try {
      const request = run(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  }).finally(() => db.close());
}

export async function loadProjects(): Promise<Project[]> {
  const kept = (await ask("readonly", (store) => store.getAll())) as Project[] | null;
  for (const project of kept ?? []) if (!here.has(project.id)) here.set(project.id, project);
  return [...here.values()].sort((a, b) => b.at.localeCompare(a.at));
}
export async function loadProject(id: string): Promise<Project | null> {
  return here.get(id) ?? ((await ask("readonly", (store) => store.get(id))) as Project | null);
}
export async function keepProject(project: Project) {
  here.set(project.id, project);
  await ask("readwrite", (store) => store.put(project));
}
export async function dropProject(id: string) {
  here.delete(id);
  await ask("readwrite", (store) => store.delete(id));
}

/** A short id from a name: what an address can hold. */
export const slugOf = (name: string) =>
  `${
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24) || "file"
  }-${Date.now().toString(36).slice(-5)}`;
