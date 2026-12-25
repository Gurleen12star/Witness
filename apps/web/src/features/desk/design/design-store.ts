import type { DesignSection } from "@witness/content/designs";

/** What a student wrote on a design problem, and how earlier tries went: kept in this browser. */
export type DesignTry = { at: string; share: number; seconds: number; timed: boolean };
export type DesignWork = {
  sheet: Partial<Record<DesignSection, string>>;
  whys: string[];
  tries: DesignTry[];
};
export type DesignWorks = Record<string, DesignWork>;

const KEY = "witness-designs";
/** Tries kept for each problem: enough for a line that shows a trend. */
const KEEP = 12;
export const NO_WORK: DesignWork = { sheet: {}, whys: [], tries: [] };

const isText = (value: unknown): value is string => typeof value === "string";

export function readDesigns(raw: string | null): DesignWorks {
  try {
    const value: unknown = JSON.parse(raw ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value as Record<string, Partial<DesignWork> | null>).flatMap(([id, work]) => {
        if (!work || typeof work !== "object") return [];
        const tries = (Array.isArray(work.tries) ? work.tries : []).filter(
          (entry) =>
            isText(entry?.at) &&
            Number.isFinite(entry.share) &&
            entry.share >= 0 &&
            entry.share <= 1 &&
            Number.isFinite(entry.seconds),
        );
        const sheet = Object.fromEntries(
          Object.entries(work.sheet ?? {}).filter(([, text]) => isText(text)),
        );
        const whys = (Array.isArray(work.whys) ? work.whys : []).map((text) =>
          isText(text) ? text : "",
        );
        return [[id, { sheet, whys, tries }]];
      }),
    );
  } catch {
    return {};
  }
}

export function loadDesigns(): DesignWorks {
  try {
    return readDesigns(localStorage.getItem(KEY));
  } catch {
    return {};
  }
}

export function storeDesign(id: string, work: DesignWork): void {
  try {
    const next = { ...loadDesigns(), [id]: { ...work, tries: work.tries.slice(-KEEP) } };
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Kept for this visit only.
  }
}

/** The best try so far, or null before the first report. */
export const bestShare = (work: DesignWork | undefined): number | null =>
  work?.tries.length ? Math.max(...work.tries.map((entry) => entry.share)) : null;
