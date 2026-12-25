/** What the student has practised: drills by id, and the best result of each paper. */
export type DrillNote = { right: number; tries: number };
export type PaperNote = { best: number; of: number; tries: number };
export type DrillNotes = { drills: Record<string, DrillNote>; papers: Record<string, PaperNote> };

const KEY = "witness-drills";
const whole = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;
const entries = (value: unknown) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.entries(value as Record<string, unknown>).filter(
        (entry): entry is [string, Record<string, unknown>] =>
          Boolean(entry[1]) && typeof entry[1] === "object",
      )
    : [];

export function readDrills(raw: string | null): DrillNotes {
  try {
    const value = JSON.parse(raw ?? "{}") as Record<string, unknown> | null;
    return {
      drills: Object.fromEntries(
        entries(value?.["drills"]).flatMap(([id, note]) =>
          whole(note["right"]) && whole(note["tries"]) && note["right"] <= note["tries"]
            ? [[id, { right: note["right"], tries: note["tries"] }]]
            : [],
        ),
      ),
      papers: Object.fromEntries(
        entries(value?.["papers"]).flatMap(([id, note]) =>
          whole(note["best"]) && whole(note["of"]) && whole(note["tries"])
            ? [[id, { best: note["best"], of: note["of"], tries: note["tries"] }]]
            : [],
        ),
      ),
    };
  } catch {
    return { drills: {}, papers: {} };
  }
}
export function loadDrills(): DrillNotes {
  try {
    return readDrills(localStorage.getItem(KEY));
  } catch {
    return { drills: {}, papers: {} };
  }
}
const save = (notes: DrillNotes) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(notes));
  } catch {
    // Kept for this visit only.
  }
  return notes;
};

export function noteDrill(id: string, right: boolean): DrillNotes {
  const notes = loadDrills();
  const before = notes.drills[id] ?? { right: 0, tries: 0 };
  return save({
    ...notes,
    drills: {
      ...notes.drills,
      [id]: { right: before.right + (right ? 1 : 0), tries: before.tries + 1 },
    },
  });
}
export function notePaper(id: string, right: number, of: number): DrillNotes {
  const notes = loadDrills();
  const before = notes.papers[id];
  return save({
    ...notes,
    papers: {
      ...notes.papers,
      [id]: { best: Math.max(before?.best ?? 0, right), of, tries: (before?.tries ?? 0) + 1 },
    },
  });
}
