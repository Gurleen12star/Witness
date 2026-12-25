import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { joinNotes } from "./join-notes";
import {
  closeNotebook,
  openNotebook,
  readNote,
  writeNote,
  type Note,
  type NotebookServer,
} from "./notebook";

/** An account's notebook in memory, as the API keeps it. */
function account(owner: string) {
  const notes = new Map<string, Note>();
  let rev = 0;
  const server: NotebookServer = {
    read: async (since) => ({ owner, notes: [...notes.values()].filter((n) => n.rev > since) }),
    write: async (key, value, base) => {
      const now = notes.get(key);
      if (now && now.rev !== base) return { saved: false, note: now };
      notes.set(key, { key, value, rev: ++rev });
      return { saved: true, rev };
    },
  };
  /** Another device saves. */
  const elsewhere = (key: string, value: string) => notes.set(key, { key, value, rev: ++rev });
  return { server, notes, elsewhere };
}
const Q = "witness-questions";
const later = () => vi.advanceTimersByTimeAsync(3000);

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(async () => {
  await closeNotebook();
  vi.useRealTimers();
});

describe("the notebook", () => {
  it("sends a change a moment later, once, with its last words", async () => {
    const { server, notes } = account("priya");
    const write = vi.spyOn(server, "write");
    await openNotebook(server);
    writeNote(Q, "1");
    writeNote(Q, "2");
    expect(readNote(Q)).toBe("2");
    await later();
    expect(write).toHaveBeenCalledTimes(1);
    expect(notes.get("questions")?.value).toBe("2");
  });

  it("brings what another device saved, and joins what both did", async () => {
    const { server, notes, elsewhere } = account("priya");
    await openNotebook(server);
    writeNote(Q, JSON.stringify({ os: { q1: { done: true, misses: 0 } } }));
    await later();
    elsewhere("questions", JSON.stringify({ os: { q2: { done: true, misses: 1 } } }));
    writeNote(Q, JSON.stringify({ os: { q3: { done: false, misses: 2 } } }));
    await later();
    expect(Object.keys(JSON.parse(notes.get("questions")?.value ?? "").os).sort()).toEqual([
      "q2",
      "q3",
    ]);
    elsewhere("designs", "{}");
    await openNotebook(server);
    expect(readNote("witness-designs")).toBe("{}");
  });

  it("tries again after the connection comes back", async () => {
    const { server, notes } = account("priya");
    await openNotebook(server);
    const write = vi.spyOn(server, "write").mockRejectedValueOnce(new Error("offline"));
    writeNote(Q, "{}");
    await later();
    expect(notes.size).toBe(0);
    await vi.advanceTimersByTimeAsync(31_000);
    expect(write).toHaveBeenCalledTimes(2);
    expect(notes.size).toBe(1);
  });

  it("never shows one student another's work", async () => {
    await openNotebook(account("priya").server);
    localStorage.setItem("witness-theme", "dark");
    localStorage.setItem("witness-sim-timed-one", "her round");
    writeNote(Q, "hers");
    await later();
    const arjun = account("arjun");
    arjun.elsewhere("quizzes", "his");
    await openNotebook(arjun.server);
    expect(readNote(Q)).toBeNull();
    expect(readNote("witness-sim-timed-one")).toBeNull();
    expect(readNote("witness-quizzes")).toBe("his");
    expect(readNote("witness-theme")).toBe("dark");
  });

  it("sends the last change on logging out, then clears this browser", async () => {
    const { server, notes } = account("priya");
    await openNotebook(server);
    writeNote(Q, "last");
    await closeNotebook();
    expect(notes.get("questions")?.value).toBe("last");
    expect(readNote(Q)).toBeNull();
  });

  it("keeps what couldn't be sent for the same student's next visit", async () => {
    const { server, notes } = account("priya");
    await openNotebook(server);
    const write = vi.spyOn(server, "write").mockRejectedValue(new Error("offline"));
    writeNote(Q, "unsent");
    await closeNotebook();
    expect(readNote(Q)).toBe("unsent");
    write.mockRestore();
    await openNotebook(server);
    await later();
    expect(notes.get("questions")?.value).toBe("unsent");
  });

  it("opens without a connection", async () => {
    localStorage.setItem(Q, "here");
    const { server } = account("priya");
    server.read = async () => Promise.reject(new Error("offline"));
    await expect(openNotebook(server)).resolves.toBeUndefined();
    expect(readNote(Q)).toBe("here");
  });
});

describe("joining two copies", () => {
  const joined = (mine: unknown, theirs: unknown, key = Q) =>
    JSON.parse(joinNotes(key, JSON.stringify(mine), JSON.stringify(theirs)));

  it("keeps every attempt once, oldest first", () => {
    const [a, b, c] = ["2026-01-01", "2026-01-02", "2026-01-03"].map((at) => ({ at, right: 1 }));
    expect(joined({ os: [a, c] }, { os: [a, b] })).toEqual({ os: [a, b, c] });
  });

  it("keeps the words of the better result", () => {
    const mine = { r: { best: 40, decision: "no", attempts: 3 } };
    const theirs = { r: { best: 90, decision: "yes", attempts: 1 } };
    expect(joined(mine, theirs)).toEqual({ r: { best: 90, decision: "yes", attempts: 3 } });
  });

  it("keeps answers in their places", () => {
    const work = (whys: string[]) => ({ d: { whys } });
    expect(joined(work(["mine", ""]), work(["theirs", "two", "three"]))).toEqual(
      work(["mine", "two", "three"]),
    );
  });

  it("holds one company's plan, the one made last", () => {
    const plan = (company: string, made: string) => ({
      said: [],
      check: { company, made, days: 7 },
    });
    expect(joined(plan("A", "2026-01-01"), plan("B", "2026-02-01")).check.company).toBe("B");
  });

  it("takes a drawing or a choice as it is here", () => {
    expect(joinNotes("witness-board-x", '{"nodes":[1]}', '{"nodes":[2]}')).toBe('{"nodes":[1]}');
    expect(joinNotes("witness-hiring-target", "google", "amazon")).toBe("google");
  });
});
