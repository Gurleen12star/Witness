import type { DeskTrackId } from "@witness/shared";
import { SERIES_FILES } from "./data/load.js";

/**
 * Placement and interview sheets: a hundred and more things to do for each round, mixed from
 * problems, quick fixes and questions. No item stands in two sheets of a track.
 */
export type SeriesKind = "placement" | "interview";
export type SeriesItem = {
  /** A problem for the editor, a quick fix, or a question. */
  kind: "problem" | "fix" | "question";
  id: string;
  title: string;
  course: string;
  /** easy, medium, hard for a problem; the kind of a quick fix. */
  note: string;
};
export type Series = {
  id: string;
  kind: SeriesKind;
  title: string;
  about: string;
  items: SeriesItem[];
};
type Row = [kind: "p" | "f" | "q", id: string, title: string, course: string, note: string];
export type SeriesFile = { SERIES: (Omit<Series, "items"> & { rows: Row[] })[] };

const KINDS = { p: "problem", f: "fix", q: "question" } as const;
const known = new Map<DeskTrackId, Promise<Series[]>>();
export function loadSeries(track: DeskTrackId): Promise<Series[]> {
  let list = known.get(track);
  if (!list) {
    list = (SERIES_FILES[track]?.() ?? Promise.resolve({ SERIES: [] })).then(({ SERIES }) =>
      SERIES.map(({ rows, ...rest }) => ({
        ...rest,
        items: rows.map(([kind, id, title, course, note]) => ({
          kind: KINDS[kind],
          id,
          title,
          course,
          note,
        })),
      })),
    );
    list.catch(() => known.delete(track));
    known.set(track, list);
  }
  return list;
}
