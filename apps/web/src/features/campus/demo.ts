import { addDays, dayOf } from "@witness/content";
import {
  CAMPUS_LIMITS,
  type CampusBatch,
  type CampusMembership,
  type CampusReport,
  type CampusStudent,
  type CampusTopic,
  type TrackId,
} from "@witness/shared";
import { readDemo } from "@/features/auth/demo";
import { LearnError } from "@/features/workspace/call";
import type { CampusSource } from "./api";

/** The preview's sample batch: numbers made up for show, and labelled so wherever they appear. */
export const SAMPLE_ID = "sample";
const SAMPLE_CODE = "SAMPLE27";
const KEY = "witness-campus";
type Saved = { batches: CampusBatch[]; joined: (CampusMembership & { code: string })[] };

const load = (): Saved => {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    if (Array.isArray(value?.batches) && Array.isArray(value.joined)) return value;
  } catch {
    // Storage can be off, or hold something else: then there are no batches.
  }
  return { batches: [], joined: [] };
};
const save = (value: Saved) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    throw new LearnError("failed", "This browser doesn't let Witness keep anything.");
  }
};

/** The same "random" numbers on every visit. */
function dice(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
}

const TOPICS: Omit<CampusTopic, "tried" | "stuck">[] = [
  ["dsa_dp", "Dynamic Programming", "ai-dp-3", "Tables With Two Sides", "dsa"],
  ["dsa_graphs", "Graphs", "ai-grph-2", "Waves, and Things in Order", "dsa"],
  ["dbms", "Database Management Systems", "ai-db-2", "Joins and Windows", "fundamentals"],
  ["os", "Operating Systems", "ai-os-2", "CPU Scheduling", "fundamentals"],
  ["javascript", "JavaScript", "js-5", "Arrays", "full_stack"],
  ["dsa_recursion", "Recursion and Backtracking", "ai-recur-3", "Boards and Pruning", "dsa"],
  ["cn", "Computer Networks", "ai-cn-3", "IP Addresses and Subnets", "fundamentals"],
  ["react", "React", "react-5", "Fetching data", "full_stack"],
].map(([course, courseTitle, module, title, track]) => ({
  course: course as string,
  courseTitle: courseTitle as string,
  module: module as string,
  title: title as string,
  track: track as TrackId,
}));

function sampleReport(today: string): CampusReport {
  const roll = dice(27);
  const monday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const students = Array.from({ length: 42 }, (_, i): CampusStudent => {
    const number = String(i + 1).padStart(2, "0");
    const effort = roll();
    const begun = i % 14 !== 13;
    const quiet = effort < 0.18 ? 22 + Math.floor(roll() * 20) : Math.floor(roll() * roll() * 18);
    const solved = begun ? Math.round(6 + effort * 130) : 0;
    const taken = begun ? Math.round(effort * 6) : 0;
    const dsa = Math.round(solved * (0.3 + roll() * 0.3));
    const core = Math.round((solved - dsa) * roll());
    return {
      id: `s${number}`,
      name: `Student ${number}`,
      roll: `SAMPLE-${number}`,
      joinedAt: `${addDays(today, -60)}T06:00:00.000Z`,
      lastDay: begun ? addDays(today, -quiet) : null,
      days: begun ? Math.max(0, Math.min(30, Math.round(effort * 26) - (quiet > 20 ? 30 : 0))) : 0,
      lessons: begun ? Math.round(8 + effort * 90) : 0,
      solved,
      points: solved * 12,
      tests: { taken, average: taken ? Math.round(44 + effort * 46) : null },
      tracks: { dsa, fundamentals: core, full_stack: solved - dsa - core },
    };
  });
  return {
    batch: {
      id: SAMPLE_ID,
      name: "Sample batch",
      college: "Example College of Engineering",
      code: SAMPLE_CODE,
      open: true,
      createdAt: `${addDays(today, -61)}T06:00:00.000Z`,
      students: students.length,
    },
    students,
    topics: TOPICS.map((topic, i) => ({ ...topic, tried: 34 - i * 2, stuck: 19 - i * 2 })),
    weeks: Array.from({ length: 8 }, (_, i) => ({
      week: addDays(monday, -7 * (7 - i)),
      active: [17, 21, 20, 26, 29, 27, 32, 31][i] ?? 0,
      solved: [88, 131, 120, 190, 236, 214, 281, 262][i] ?? 0,
    })),
    today,
  };
}

/** The visitor's own numbers, from this browser, for a batch of their own that they joined. */
async function ownNumbers(member: CampusMembership): Promise<CampusStudent> {
  const source = (await import("@/features/workspace/local-source")).localSource();
  const attendance = await source.dashboard.attendance();
  let done: { lessons?: unknown[]; tasks?: Record<string, { solved?: boolean; points?: number }> } =
    {};
  let name = "You";
  try {
    done = JSON.parse(localStorage.getItem("witness-demo-progress") ?? "{}") as typeof done;
    const student = JSON.parse(readDemo("witness-demo-student") ?? "{}") as { name?: string };
    name = student.name?.trim() || name;
  } catch {
    // Nothing done yet.
  }
  const tasks = Object.values(done.tasks ?? {});
  return {
    id: member.id,
    name,
    roll: member.roll,
    joinedAt: member.joinedAt,
    lastDay: attendance.days.at(-1)?.date ?? null,
    days: attendance.lastThirty,
    lessons: done.lessons?.length ?? 0,
    solved: tasks.filter((task) => task.solved).length,
    points: tasks.reduce((sum, task) => sum + (task.points ?? 0), 0),
    tests: { taken: 0, average: null },
    tracks: {},
  };
}

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () =>
  [...crypto.getRandomValues(new Uint8Array(8))].map((n) => LETTERS[n % 32]).join("");
const missing = () => new LearnError("not-found", "That batch doesn't exist in this browser.");

/** Placement batches in the preview: a sample one to look at, and the visitor's own. */
export function demoCampus(): CampusSource {
  const own = (id: string) => {
    const batch = load().batches.find((entry) => entry.id === id);
    if (!batch) throw missing();
    return batch;
  };
  const counted = (batch: CampusBatch): CampusBatch => ({
    ...batch,
    students: load().joined.filter((entry) => entry.code === batch.id).length,
  });
  const open = (code: string) => {
    const today = dayOf(new Date());
    if (code === SAMPLE_CODE) return sampleReport(today).batch;
    const batch = load().batches.find((entry) => entry.code === code && entry.open);
    if (!batch)
      throw new LearnError(
        "not-found",
        "No open batch has this code. In this preview, try SAMPLE27, or a batch made in this browser.",
      );
    return batch;
  };
  const list = () =>
    load().joined.map(({ id, batch, college, roll, joinedAt }) => ({
      id,
      batch,
      college,
      roll,
      joinedAt,
    }));
  return {
    local: true,
    batches: async () => [...load().batches.map(counted), sampleReport(dayOf(new Date())).batch],
    async make({ name, college }) {
      const saved = load();
      if (saved.batches.length >= CAMPUS_LIMITS.batches)
        throw new LearnError("refused", "That's enough batches. Delete an old one first.");
      const batch: CampusBatch = {
        id: crypto.randomUUID(),
        name,
        college,
        code: newCode(),
        open: true,
        createdAt: new Date().toISOString(),
        students: 0,
      };
      save({ ...saved, batches: [batch, ...saved.batches] });
      return batch;
    },
    async change(id, changes) {
      const batch = own(id);
      const next = {
        ...batch,
        ...(changes.name === undefined ? {} : { name: changes.name }),
        ...(changes.open === undefined ? {} : { open: changes.open }),
        ...(changes.newCode ? { code: newCode() } : {}),
      };
      const saved = load();
      save({ ...saved, batches: saved.batches.map((entry) => (entry.id === id ? next : entry)) });
      return counted(next);
    },
    async remove(id) {
      own(id);
      const saved = load();
      save({
        batches: saved.batches.filter((entry) => entry.id !== id),
        joined: saved.joined.filter((entry) => entry.code !== id),
      });
    },
    async report(id) {
      const today = dayOf(new Date());
      if (id === SAMPLE_ID) return sampleReport(today);
      const batch = counted(own(id));
      const members = load().joined.filter((entry) => entry.code === id);
      const students = await Promise.all(members.map(ownNumbers));
      return { batch, students, topics: [], weeks: [], today };
    },
    async removeStudent(batch, student) {
      own(batch);
      const saved = load();
      save({ ...saved, joined: saved.joined.filter((entry) => entry.id !== student) });
    },
    async invite(code) {
      const { name, college, id } = open(code);
      return { name, college, by: id === SAMPLE_ID ? "Witness, to try it" : "you" };
    },
    memberships: async () => list(),
    async join(code, roll) {
      const batch = open(code);
      const saved = load();
      const before = saved.joined.find((entry) => entry.code === batch.id);
      const entry = {
        id: before?.id ?? crypto.randomUUID(),
        batch: batch.name,
        college: batch.college,
        roll,
        joinedAt: before?.joinedAt ?? new Date().toISOString(),
        code: batch.id,
      };
      save({
        ...saved,
        joined: [entry, ...saved.joined.filter((other) => other.code !== batch.id)],
      });
      return list();
    },
    async leave(id) {
      const saved = load();
      save({ ...saved, joined: saved.joined.filter((entry) => entry.id !== id) });
      return list();
    },
  };
}
