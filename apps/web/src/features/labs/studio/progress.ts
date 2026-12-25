import { readNote, writeNote } from "@/lib/notebook";

type Kept = { done: string[]; last?: string };

/** Which guided labs of a studio are finished, and which was open last: kept with the notebook. */
export function labProgress(key: string) {
  const read = (): Kept => {
    try {
      const kept = JSON.parse(readNote(key) ?? "null") as Partial<Kept> | null;
      return {
        done: Array.isArray(kept?.done) ? kept.done.filter((id) => typeof id === "string") : [],
        ...(typeof kept?.last === "string" ? { last: kept.last } : {}),
      };
    } catch {
      return { done: [] };
    }
  };
  return {
    done: (): ReadonlySet<string> => new Set(read().done),
    last: () => read().last,
    open: (id: string) => writeNote(key, JSON.stringify({ ...read(), last: id })),
    finish: (id: string): ReadonlySet<string> => {
      const kept = read();
      const done = [...new Set([...kept.done, id])];
      writeNote(key, JSON.stringify({ ...kept, done }));
      return new Set(done);
    },
  };
}
