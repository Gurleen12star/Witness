/** The questions a student has answered in practice, by set: kept in this browser. */
export type QuestionNote = {
  /** Answered: the right option was chosen, or the student's own words were marked. */
  done: boolean;
  /** Wrong answers before that. */
  misses: number;
};
export type QuestionNotes = Record<string, Record<string, QuestionNote>>;

const KEY = "witness-questions";
const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

export function readQuestions(raw: string | null): QuestionNotes {
  try {
    const value: unknown = JSON.parse(raw ?? "{}");
    if (!isRecord(value)) return {};
    return Object.fromEntries(
      Object.entries(value).flatMap(([set, notes]) =>
        isRecord(notes)
          ? [
              [
                set,
                Object.fromEntries(
                  Object.entries(notes).flatMap(([id, note]) =>
                    isRecord(note) &&
                    typeof note["done"] === "boolean" &&
                    Number.isInteger(note["misses"]) &&
                    Number(note["misses"]) >= 0
                      ? [[id, { done: note["done"], misses: Number(note["misses"]) }]]
                      : [],
                  ),
                ),
              ],
            ]
          : [],
      ),
    );
  } catch {
    return {};
  }
}
export function loadQuestions(): QuestionNotes {
  try {
    return readQuestions(localStorage.getItem(KEY));
  } catch {
    return {};
  }
}
const save = (notes: QuestionNotes) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(notes));
  } catch {
    // Kept for this visit only.
  }
  return notes;
};

export function noteQuestion(set: string, id: string, right: boolean): QuestionNotes {
  const notes = loadQuestions();
  const before = notes[set]?.[id] ?? { done: false, misses: 0 };
  return save({
    ...notes,
    [set]: {
      ...notes[set],
      [id]: { done: before.done || right, misses: before.misses + (right ? 0 : 1) },
    },
  });
}
export function clearQuestions(set: string): QuestionNotes {
  return save(Object.fromEntries(Object.entries(loadQuestions()).filter(([id]) => id !== set)));
}

/** How many of a set's questions are answered, never more than it has now. */
export const answeredIn = (notes: QuestionNotes, set: string, total: number): number =>
  Math.min(total, Object.values(notes[set] ?? {}).filter((note) => note.done).length);
