import type { Difficulty, JsonValue, SolveType } from "@witness/shared";
import {
  family,
  made,
  problem,
  sum,
  whole,
  type Family,
  type Gen,
  type Problem,
  type Rng,
} from "../kit.js";

/** Operating systems in code: schedulers, page replacement, disks, memory and deadlock. */

type Ask<R> = {
  id: string;
  name: string;
  text: string;
  returns: SolveType;
  level?: Difficulty;
  get: (run: R) => JsonValue;
  hint: string;
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/* ------------------------------------------------------------------------------ Scheduling */

type Run = {
  finish: number[];
  order: number[];
  wait: number[];
  turn: number[];
  first: number[];
  idle: number;
  switches: number;
};
type Job = { at: number; need: number; rank: number };
/** Runs jobs a unit at a time: `pick` names the one to run now among those that are ready. */
function schedule(
  jobs: Job[],
  pick: (ready: number[], left: number[], now: number, running: number | null) => number,
): Run {
  const left = jobs.map((job) => job.need);
  const [finish, first] = [jobs.map(() => 0), jobs.map(() => -1)];
  const order: number[] = [];
  let [now, idle, switches, running, last] = [
    0,
    0,
    0,
    null as number | null,
    null as number | null,
  ];
  while (left.some(Boolean)) {
    const ready = range(jobs.length).filter((i) => (left[i] ?? 0) > 0 && (jobs[i]?.at ?? 0) <= now);
    if (!ready.length) {
      now += 1;
      idle += 1;
      running = null;
      continue;
    }
    const i = pick(ready, left, now, running);
    if (last !== null && last !== i) switches += 1;
    if ((first[i] ?? 0) < 0) first[i] = now;
    left[i] = (left[i] ?? 0) - 1;
    now += 1;
    running = last = i;
    if (!left[i]) {
      finish[i] = now;
      order.push(i);
      running = null;
    }
  }
  const turn = jobs.map((job, i) => (finish[i] ?? 0) - job.at);
  return {
    finish,
    order,
    turn,
    wait: turn.map((t, i) => t - (jobs[i]?.need ?? 0)),
    first,
    idle,
    switches,
  };
}
const least = (ready: number[], by: (i: number) => number) =>
  ready.reduce((a, b) => (by(b) < by(a) ? b : a));
function roundRobin(jobs: Job[], slice: number): Run {
  const line: number[] = [];
  const seen = new Set<number>();
  let used = 0;
  const come = (now: number) => {
    const fresh = range(jobs.length)
      .filter((i) => !seen.has(i) && (jobs[i]?.at ?? 0) <= now)
      .sort((a, b) => (jobs[a]?.at ?? 0) - (jobs[b]?.at ?? 0) || a - b);
    for (const i of fresh) {
      seen.add(i);
      line.push(i);
    }
  };
  let current: number | null = null;
  return schedule(jobs, (_, left, now) => {
    come(now);
    if (current !== null && ((left[current] ?? 0) === 0 || used === slice)) {
      if (left[current]) line.push(current);
      current = null;
    }
    if (current === null) {
      current = line.shift() ?? 0;
      used = 0;
    }
    used += 1;
    return current;
  });
}
const POLICIES: {
  id: string;
  name: string;
  text: string;
  cols: 2 | 3;
  slice?: boolean;
  level: Difficulty;
  run: (jobs: Job[], slice: number) => Run;
  hint: string;
}[] = [
  {
    id: "fcfs",
    name: "First Come, First Served",
    cols: 2,
    level: "easy",
    text: "The processor runs jobs in the order they arrive, each to its end; of two that arrive together, the one with the smaller index first.",
    run: (jobs) =>
      schedule(jobs, (ready, _, __, on) => on ?? least(ready, (i) => jobs[i]?.at ?? 0)),
    hint: "Go through the jobs by arrival. Each begins at the later of: its arrival, and the end of the one before.",
  },
  {
    id: "sjf",
    name: "Shortest Job First",
    cols: 2,
    level: "medium",
    text: "Whenever the processor is free, it takes the waiting job that needs the least time (of equal ones, the smaller index) and runs it to its end.",
    run: (jobs) =>
      schedule(jobs, (ready, _, __, on) => on ?? least(ready, (i) => jobs[i]?.need ?? 0)),
    hint: "Only jobs that have arrived may be chosen. A heap of (need, index) helps.",
  },
  {
    id: "srtf",
    name: "Shortest Time Left",
    cols: 2,
    level: "hard",
    text: "At every moment the job with the least time left runs (of equal ones, the smaller index). A new, shorter job takes the processor away from the running one.",
    run: (jobs) => schedule(jobs, (ready, left) => least(ready, (i) => left[i] ?? 0)),
    hint: "The choice can only change when a job arrives or ends, or simply simulate one unit at a time.",
  },
  {
    id: "rr",
    name: "Round Robin",
    cols: 2,
    slice: true,
    level: "medium",
    text: "Waiting jobs stand in a queue. The first one runs for at most `slice` units; if it isn't finished, it goes to the end of the queue. A job that arrives in the very moment a slice ends stands in front of the one that goes back. Jobs that arrive together join by index.",
    run: roundRobin,
    hint: "Put the jobs that have arrived meanwhile into the queue before the one that was running.",
  },
  {
    id: "prio",
    name: "By Priority",
    cols: 3,
    level: "medium",
    text: "Whenever the processor is free, it takes the waiting job with the smallest priority number (of equal ones, the smaller index) and runs it to its end.",
    run: (jobs) =>
      schedule(jobs, (ready, _, __, on) => on ?? least(ready, (i) => jobs[i]?.rank ?? 0)),
    hint: "The same loop as shortest job first, with another key.",
  },
  {
    id: "prio-now",
    name: "By Priority, at Once",
    cols: 3,
    level: "hard",
    text: "At every moment the job with the smallest priority number runs (of equal ones, the smaller index). A more important job takes the processor away as soon as it arrives.",
    run: (jobs) => schedule(jobs, (ready) => least(ready, (i) => jobs[i]?.rank ?? 0)),
    hint: "Simulate unit by unit: who's ready, and who among them is most important?",
  },
];
const RUN_ASKS: Ask<Run>[] = [
  {
    id: "finish",
    name: "When Is Each Job Done?",
    text: "Return for each job the time at which it's finished.",
    returns: "int[]",
    get: (r) => r.finish,
    hint: "Store the time under the job's own index, not under its place in the order.",
  },
  {
    id: "wait",
    name: "How Long Does Each Job Wait?",
    text: "Return for each job how long it waits: the time from its arrival to its end, minus the time it runs.",
    returns: "int[]",
    get: (r) => r.wait,
    hint: "Waiting = finish - arrival - need.",
  },
  {
    id: "total-wait",
    name: "Total Waiting Time",
    text: "Return the sum of all waiting times. (A job waits from its arrival to its end, minus the time it runs.)",
    returns: "int",
    get: (r) => sum(r.wait),
    hint: "Waiting = finish - arrival - need. The average is this sum divided by the number of jobs.",
  },
  {
    id: "total-turn",
    name: "Total Turnaround Time",
    text: "Return the sum of all turnaround times: from a job's arrival to its end.",
    returns: "int",
    get: (r) => sum(r.turn),
    hint: "Turnaround = finish - arrival.",
  },
  {
    id: "longest-wait",
    name: "Who Waits Longest?",
    text: "Return the index of the job that waits longest from its arrival to its end, without the time it runs. If several do, return the smallest index.",
    returns: "int",
    get: (r) => r.wait.indexOf(Math.max(...r.wait)),
    hint: "Work out every waiting time first, then look for the largest.",
  },
  {
    id: "order",
    name: "Order of Finishing",
    text: "Return the indexes of the jobs in the order in which they finish.",
    returns: "int[]",
    get: (r) => r.order,
    hint: "Note a job the moment its last unit is done.",
  },
  {
    id: "response",
    name: "First Time on the Processor",
    text: "Return for each job how long it takes from its arrival until it runs for the first time.",
    returns: "int[]",
    get: (r) => r.first,
    hint: "Remember the first moment of each job, and never overwrite it.",
  },
  {
    id: "idle",
    name: "Doing Nothing",
    text: "Return how many units of time the processor is idle before the last job ends.",
    returns: "int",
    get: (r) => r.idle,
    hint: "It's idle while nobody has arrived who still needs time.",
  },
];
const jobsGen = (cols: 2 | 3): Gen<number[][]> =>
  made(
    `1 to 100 jobs, each \`[arrival, need${cols === 3 ? ", priority" : ""}]\`: arrival from 0 to 300, need from 1 to 12${cols === 3 ? ", priority from 1 to 9" : ""}`,
    (rng, big) => {
      const count = big ? 60 : rng.int(3, 5);
      return range(count).map(() => [
        rng.int(0, big ? 300 : 9),
        rng.int(1, big ? 12 : 7),
        ...(cols === 3 ? [rng.int(1, 9)] : []),
      ]);
    },
    [
      cols === 3 ? [[4, 3, 1]] : [[4, 3]],
      cols === 3
        ? [
            [0, 2, 5],
            [0, 2, 5],
          ]
        : [
            [0, 2],
            [0, 2],
          ],
    ],
  );
const toJobs = (rows: number[][]): Job[] =>
  rows.map(([at = 0, need = 1, rank = 0]) => ({ at, need, rank }));
const scheduling = (): Problem[] =>
  POLICIES.flatMap((policy) =>
    [
      ...RUN_ASKS,
      ...(policy.id === "fcfs" || policy.id === "idle"
        ? []
        : [
            {
              id: "switches",
              name: "Changes of the Job",
              text: "Return how often the processor changes from one job to a different one. (Being idle in between doesn't matter.)",
              returns: "int",
              get: (r: Run) => r.switches,
              hint: "Compare each unit's job with the job that ran last.",
            } satisfies Ask<Run>,
          ]),
    ]
      .filter((ask) => ask.id !== "idle" || policy.id === "fcfs")
      .map((ask) => {
        const get = (rows: number[][], slice: number) => {
          const run = policy.run(toJobs(rows), slice);
          return ask.id === "response"
            ? run.first.map((t, i) => t - (rows[i]?.[0] ?? 0))
            : ask.get(run);
        };
        const base = {
          slug: `run-${policy.id}-${ask.id}`,
          title: `${policy.name}: ${ask.name}`,
          level: policy.level,
          module: 2,
          tags: ["scheduling", policy.id === "rr" ? "round robin" : "simulation"],
          text: [
            `\`jobs[i]\` is a job: ${policy.cols === 3 ? "`[arrival, need, priority]`" : "`[arrival, need]`"}. ${policy.text}`,
            ask.text,
          ],
          name: "run",
          returns: ask.returns,
          hints: [
            policy.hint,
            ask.hint,
            "The processor may be idle while nobody has arrived yet: let the clock run on.",
          ] as [string, string, string],
          mistake: "Choosing a job that hasn't arrived yet.",
        };
        return policy.slice
          ? problem<[number[][], number]>({
              ...base,
              params: [
                ["jobs", "int[][]", jobsGen(2)],
                ["slice", "int", whole(1, 4)],
              ],
              solve: get,
            })
          : problem<[number[][]]>({
              ...base,
              params: [["jobs", "int[][]", jobsGen(policy.cols)]],
              solve: (rows) => get(rows, 0),
            });
      }),
  );

/* ------------------------------------------------------------------------- Page replacement */

type Pages = { faults: number; frames: number[]; out: number[]; missed: number[] };
type Victim = (
  frames: number[],
  state: {
    at: number;
    uses: number[];
    last: Map<number, number>;
    came: Map<number, number>;
    count: Map<number, number>;
    marks: Map<number, boolean>;
  },
) => number;
function paging(uses: number[], room: number, victim: Victim): Pages {
  const state = {
    at: 0,
    uses,
    last: new Map<number, number>(),
    came: new Map<number, number>(),
    count: new Map<number, number>(),
    marks: new Map<number, boolean>(),
  };
  const run: Pages = { faults: 0, frames: [], out: [], missed: [] };
  uses.forEach((page, at) => {
    state.at = at;
    if (!run.frames.includes(page)) {
      run.faults += 1;
      run.missed.push(at);
      if (run.frames.length === room) {
        const gone = victim(run.frames, state);
        run.out.push(gone);
        run.frames.splice(run.frames.indexOf(gone), 1);
        state.count.delete(gone);
      }
      run.frames.push(page);
      state.came.set(page, at);
    }
    state.last.set(page, at);
    state.count.set(page, (state.count.get(page) ?? 0) + 1);
    state.marks.set(page, true);
  });
  return run;
}
const by = (map: Map<number, number>) => (a: number, b: number) =>
  (map.get(a) ?? 0) - (map.get(b) ?? 0);
const PAGERS: {
  id: string;
  name: string;
  text: string;
  level: Difficulty;
  victim: Victim;
  hint: string;
}[] = [
  {
    id: "fifo",
    name: "First In, First Out",
    level: "easy",
    text: "the page that has been in memory longest goes",
    victim: (f, s) => [...f].sort(by(s.came))[0] ?? 0,
    hint: "A queue of the pages in memory. Using a page again doesn't move it.",
  },
  {
    id: "lru",
    name: "Least Recently Used",
    level: "medium",
    text: "the page whose last use is longest ago goes",
    victim: (f, s) => [...f].sort(by(s.last))[0] ?? 0,
    hint: "Every use moves the page to the end of the order, also a hit.",
  },
  {
    id: "best",
    name: "The Best Possible",
    level: "hard",
    text: "the page that will be needed again latest goes; a page that's never needed again goes first (of several such, the one with the smallest number)",
    victim: (f, s) => {
      const next = (p: number) => {
        const i = s.uses.indexOf(p, s.at + 1);
        return i < 0 ? Infinity : i;
      };
      return [...f].sort((a, b) => (next(a) === next(b) ? a - b : next(b) - next(a)))[0] ?? 0;
    },
    hint: "Look ahead: where does each page in memory occur next?",
  },
  {
    id: "mru",
    name: "Most Recently Used",
    level: "medium",
    text: "the page that was used last goes",
    victim: (f, s) => [...f].sort(by(s.last)).at(-1) ?? 0,
    hint: "It sounds odd, but it's right for a loop that's a little too long for the memory.",
  },
  {
    id: "lfu",
    name: "Least Often Used",
    level: "medium",
    text: "the page with the fewest uses since it came in goes; of several, the one that came in first",
    victim: (f, s) => [...f].sort((a, b) => by(s.count)(a, b) || by(s.came)(a, b))[0] ?? 0,
    hint: "The count begins at 1 when the page comes in, and is forgotten when it leaves.",
  },
  {
    id: "chance",
    name: "Second Chance",
    level: "hard",
    text: "pages stand in a queue in the order they came in. The first one goes, unless it has been used since it last stood at the front of the queue or came in as a hit: such a page loses its mark and moves to the end of the queue. (Coming in doesn't set the mark; every later use does.)",
    victim: (f) => f[0] ?? 0,
    hint: "A queue of (page, mark). While the first one is marked, take the mark away and put it at the end.",
  },
];
/** Second chance needs a queue that changes while it looks, so it has a run of its own. */
function secondChance(uses: number[], room: number): Pages {
  const run: Pages = { faults: 0, frames: [], out: [], missed: [] };
  let line: { page: number; mark: boolean }[] = [];
  uses.forEach((page, at) => {
    const found = line.find((entry) => entry.page === page);
    if (found) {
      found.mark = true;
      return;
    }
    run.faults += 1;
    run.missed.push(at);
    if (line.length === room) {
      while (line[0]?.mark) line = [...line.slice(1), { page: line[0].page, mark: false }];
      run.out.push(line.shift()?.page ?? 0);
    }
    line.push({ page, mark: false });
  });
  run.frames = line.map((entry) => entry.page);
  return run;
}
const PAGE_ASKS: Ask<Pages & { uses: number }>[] = [
  {
    id: "faults",
    name: "Page Faults",
    text: "Return the number of page faults: uses of a page that isn't in memory.",
    returns: "int",
    get: (r) => r.faults,
    hint: "The first use of each page is always a fault.",
  },
  {
    id: "hits",
    name: "Hits",
    text: "Return how many uses find their page in memory.",
    returns: "int",
    get: (r) => r.uses - r.faults,
    hint: "Every use is either a hit or a fault.",
  },
  {
    id: "left",
    name: "What's Left in Memory",
    text: "Return the pages that are in memory at the end, in ascending order.",
    returns: "int[]",
    get: (r) => [...r.frames].sort((a, b) => a - b),
    hint: "Keep the pages in memory apart from the bookkeeping for the choice.",
  },
  {
    id: "gone",
    name: "Thrown Out",
    text: "Return the pages in the order in which they're thrown out.",
    returns: "int[]",
    get: (r) => r.out,
    hint: "Only a fault with a full memory throws a page out.",
  },
  {
    id: "when",
    name: "Where the Faults Are",
    text: "Return the indexes in `pages` at which a page fault happens.",
    returns: "int[]",
    get: (r) => r.missed,
    hint: "Note the index when the page isn't there.",
  },
];
const pagesGen: Gen<number[]> = made(
  "1 to 500 page numbers from 0 to 20",
  (rng, big) => rng.many(big ? 400 : rng.int(9, 13), () => rng.int(big ? 0 : 1, big ? 20 : 6)),
  [[3], [1, 1, 1]],
);
const pages = (): Problem[] =>
  PAGERS.flatMap((pager) =>
    PAGE_ASKS.map((ask) =>
      problem<[number[], number]>({
        slug: `page-${pager.id}-${ask.id}`,
        title: `${pager.name}: ${ask.name}`,
        level: pager.level,
        module: 4,
        tags: ["virtual memory", "page replacement"],
        text: [
          `A program uses the pages in \`pages\`, one after the other. The memory has room for \`frames\` pages and is empty at first. A page that isn't there is loaded. When the memory is full, ${pager.text}.`,
          ask.text,
        ],
        name: "replace",
        params: [
          ["pages", "int[]", pagesGen],
          ["frames", "int", whole(2, 4, 8)],
        ],
        returns: ask.returns,
        solve: (uses, room) => {
          const run =
            pager.id === "chance" ? secondChance(uses, room) : paging(uses, room, pager.victim);
          return ask.get({ ...run, uses: uses.length });
        },
        hints: [
          pager.hint,
          ask.hint,
          "Go use by use: hit or fault? If it's a fault, is there a free frame?",
        ],
        mistake: "Throwing a page out while there's still a free frame.",
      }),
    ),
  );

/* --------------------------------------------------------------------------------- Disks */

type Ride = { order: number[]; way: number; longest: number };
const ride = (start: number, stops: number[], order: number[]): Ride => {
  const steps = stops.map((to, i) => Math.abs(to - (i ? (stops[i - 1] ?? 0) : start)));
  return { order, way: sum(steps), longest: Math.max(0, ...steps) };
};
const LAST = 199;
const DISKS: {
  id: string;
  name: string;
  text: string;
  level: Difficulty;
  go: (at: number, asks: number[]) => Ride;
  hint: string;
}[] = [
  {
    id: "fcfs",
    name: "In Order",
    level: "easy",
    text: "The arm serves the requests in the order of the list.",
    go: (at, asks) => ride(at, asks, asks),
    hint: "Add up the distances between neighbours, the start included.",
  },
  {
    id: "sstf",
    name: "Nearest First",
    level: "medium",
    text: "The arm always serves the nearest request next; if two are equally near, the one with the smaller number.",
    go: (at, asks) => {
      const left = [...asks],
        order: number[] = [];
      let here = at;
      while (left.length) {
        const next = left.reduce((a, b) =>
          Math.abs(b - here) < Math.abs(a - here) ||
          (Math.abs(b - here) === Math.abs(a - here) && b < a)
            ? b
            : a,
        );
        left.splice(left.indexOf(next), 1);
        order.push(next);
        here = next;
      }
      return ride(at, order, order);
    },
    hint: "After every move look again: the nearest one changes.",
  },
  {
    id: "scan",
    name: "The Lift",
    level: "medium",
    text: `The arm first moves up to the last track, ${LAST}, serving what lies on its way, and then down to the lowest request. If no request lies below the start, it stops at the highest one instead of going to the end.`,
    go: (at, asks) => {
      const s = [...asks].sort((a, b) => a - b);
      const up = s.filter((v) => v >= at),
        down = s.filter((v) => v < at).reverse();
      return ride(at, down.length ? [...up, LAST, ...down] : up, [...up, ...down]);
    },
    hint: "Sort, and split at the start: upwards ascending, then downwards.",
  },
  {
    id: "look",
    name: "The Lift That Looks",
    level: "medium",
    text: "The arm first moves up to the highest request, serving what lies on its way, and then down to the lowest one. It never goes further than there's something to do.",
    go: (at, asks) => {
      const s = [...asks].sort((a, b) => a - b);
      const order = [...s.filter((v) => v >= at), ...s.filter((v) => v < at).reverse()];
      return ride(at, order, order);
    },
    hint: "The way up is (highest - start), if there's anything above.",
  },
  {
    id: "c-scan",
    name: "One Way Only",
    level: "medium",
    text: `The arm moves up to the last track, ${LAST}, serving what lies on its way, then jumps back to track 0 (the jump counts as ${LAST} tracks) and moves up again to the highest request it hasn't served. If none is left after the way up, it stops at the highest request.`,
    go: (at, asks) => {
      const s = [...asks].sort((a, b) => a - b);
      const up = s.filter((v) => v >= at),
        low = s.filter((v) => v < at);
      return ride(at, low.length ? [...up, LAST, 0, ...low] : up, [...up, ...low]);
    },
    hint: "Everybody waits about equally long this way: that's why it's used.",
  },
  {
    id: "c-look",
    name: "One Way, and Looking",
    level: "medium",
    text: "The arm moves up to the highest request, serving what lies on its way, then goes straight to the lowest request and moves up again until all are served.",
    go: (at, asks) => {
      const s = [...asks].sort((a, b) => a - b);
      const order = [...s.filter((v) => v >= at), ...s.filter((v) => v < at)];
      return ride(at, order, order);
    },
    hint: "Sort, and begin at the first one that's not below the start; then wrap round.",
  },
];
const DISK_ASKS: Ask<Ride>[] = [
  {
    id: "way",
    name: "How Far Does the Arm Move?",
    text: "Return how many tracks the arm moves in all.",
    returns: "int",
    get: (r) => r.way,
    hint: "Add up the distances between one stop and the next.",
  },
  {
    id: "order",
    name: "Who Is Served When?",
    text: "Return the requests in the order in which they're served.",
    returns: "int[]",
    get: (r) => r.order,
    hint: "Tracks at the ends of the disk aren't requests.",
  },
  {
    id: "longest",
    name: "The Longest Move",
    text: "Return the longest single move between one stop and the next.",
    returns: "int",
    get: (r) => r.longest,
    hint: "Keep the largest distance while you add them up.",
  },
];
const asksGen: Gen<number[]> = made(
  `1 to 100 different tracks from 1 to ${LAST - 1}`,
  (rng, big) => {
    const seen = new Set<number>();
    const size = big ? 90 : rng.int(5, 7);
    while (seen.size < size) seen.add(rng.int(1, LAST - 1));
    return [...seen];
  },
  [[50], [10, 180]],
);
const disks = (): Problem[] =>
  DISKS.flatMap((disk) =>
    DISK_ASKS.map((ask) =>
      problem<[number, number[]]>({
        slug: `disk-${disk.id}-${ask.id}`,
        title: `Disk Arm, ${disk.name}: ${ask.name}`,
        level: disk.level,
        module: 6,
        tags: ["disk scheduling", "simulation"],
        text: [
          `A disk has the tracks 0 to ${LAST}. Its arm stands at \`start\`, and \`requests\` wait. ${disk.text}`,
          ask.text,
        ],
        name: "arm",
        params: [
          ["start", "int", whole(20, 170)],
          ["requests", "int[]", asksGen],
        ],
        returns: ask.returns,
        solve: (start, asks) => ask.get(disk.go(start, asks)),
        hints: [
          disk.hint,
          ask.hint,
          "A request exactly at the start is served at once, without a move.",
        ],
        mistake: "Forgetting the way from the start to the first request.",
      }),
    ),
  );

/* -------------------------------------------------------------------------------- Memory */

type Placed = { where: number[]; holes: number[] };
const FITS: {
  id: string;
  name: string;
  text: string;
  pick: (holes: number[], need: number, from: number) => number;
  hint: string;
}[] = [
  {
    id: "first",
    name: "First Fit",
    text: "the first hole that's large enough",
    pick: (h, n) => h.findIndex((v) => v >= n),
    hint: "From the left, stop at the first that's large enough.",
  },
  {
    id: "best",
    name: "Best Fit",
    text: "the smallest hole that's large enough; of equal ones, the first",
    pick: (h, n) => h.reduce((a, v, i) => (v >= n && (a < 0 || v < (h[a] ?? 0)) ? i : a), -1),
    hint: "Look at all holes and keep the tightest one that fits.",
  },
  {
    id: "worst",
    name: "Worst Fit",
    text: "the largest hole, if it's large enough; of equal ones, the first",
    pick: (h, n) => {
      const i = h.indexOf(Math.max(...h));
      return (h[i] ?? 0) >= n ? i : -1;
    },
    hint: "The idea: what's left over should still be useful.",
  },
  {
    id: "next",
    name: "Next Fit",
    text: "the first hole that's large enough, looking from the hole that was used last (from the first hole in the beginning) and round again from the front",
    pick: (h, n, from) => {
      for (let k = 0; k < h.length; k += 1) {
        const i = (from + k) % h.length;
        if ((h[i] ?? 0) >= n) return i;
      }
      return -1;
    },
    hint: "Remember the place of the last success, and go round with the remainder.",
  },
];
function place(
  holes: number[],
  needs: number[],
  pick: (h: number[], n: number, from: number) => number,
): Placed {
  const left = [...holes];
  let from = 0;
  const where = needs.map((need) => {
    const i = pick(left, need, from);
    if (i >= 0) {
      left[i] = (left[i] ?? 0) - need;
      from = i;
    }
    return i;
  });
  return { where, holes: left };
}
const FIT_ASKS: Ask<Placed>[] = [
  {
    id: "where",
    name: "Who Goes Where?",
    text: "Return for each program the index of its hole, or -1 if none is large enough at that moment.",
    returns: "int[]",
    get: (r) => r.where,
    hint: "A hole gets smaller with every program in it.",
  },
  {
    id: "left",
    name: "What's Left of the Holes?",
    text: "Return the sizes of the holes at the end.",
    returns: "int[]",
    get: (r) => r.holes,
    hint: "A program that finds no hole changes nothing.",
  },
  {
    id: "failed",
    name: "Left Outside",
    text: "Return how many programs find no hole.",
    returns: "int",
    get: (r) => r.where.filter((v) => v < 0).length,
    hint: "Together the holes may be large enough, and still nothing fits: that's fragmentation.",
  },
  {
    id: "largest",
    name: "The Largest Hole at the End",
    text: "Return the size of the largest hole at the end.",
    returns: "int",
    get: (r) => Math.max(...r.holes),
    hint: "It tells how large a program can still come in.",
  },
];
const memory = (): Problem[] =>
  FITS.flatMap((fit) =>
    FIT_ASKS.map((ask) =>
      problem<[number[], number[]]>({
        slug: `fit-${fit.id}-${ask.id}`,
        title: `${fit.name}: ${ask.name}`,
        level: "easy",
        module: 4,
        tags: ["memory", "allocation"],
        text: [
          `\`holes\` are the sizes of the free parts of memory, \`programs\` the sizes of programs that come one after the other. Each gets ${fit.text}, and what it doesn't need stays free in that hole.`,
          ask.text,
        ],
        name: "place",
        params: [
          [
            "holes",
            "int[]",
            made(
              "1 to 100 sizes from 10 to 600",
              (rng: Rng, big: boolean) =>
                rng.many(big ? 80 : rng.int(4, 5), () => rng.int(1, 60) * 10),
              [[100]],
            ),
          ],
          [
            "programs",
            "int[]",
            made(
              "1 to 100 sizes from 10 to 500",
              (rng: Rng, big: boolean) =>
                rng.many(big ? 90 : rng.int(4, 6), () => rng.int(1, 45) * 10),
              [[100], [500, 10]],
            ),
          ],
        ],
        returns: ask.returns,
        solve: (holes, programs) => ask.get(place(holes, programs, fit.pick)),
        hints: [fit.hint, ask.hint, "Keep a copy of the holes and change it."],
        mistake: "Giving a hole away twice: after the first program only the rest is free.",
      }),
    ),
  );

/* ------------------------------------------------------------------------- Single questions */

const one = <A extends JsonValue[]>(
  slug: string,
  title: string,
  level: Difficulty,
  module: number,
  tags: string[],
  text: string | string[],
  params: Parameters<typeof problem<A>>[0]["params"],
  returns: SolveType,
  solve: (...args: A) => JsonValue,
  hints: [string, string, string],
  mistake: string,
  more: Partial<Parameters<typeof problem<A>>[0]> = {},
) =>
  problem<A>({
    slug,
    title,
    level,
    module,
    tags,
    text,
    name: "solve",
    params,
    returns,
    solve,
    hints,
    mistake,
    ...more,
  });
const waits = made(
  "0 to 300 pairs `[a, b]`: process a waits for something that b holds; numbers from 0 to 29",
  (rng: Rng, big: boolean) =>
    rng.many(big ? 32 : rng.int(4, 6), () => {
      const a = rng.int(0, big ? 29 : 5);
      return [a, (a + rng.int(1, big ? 28 : 5)) % (big ? 30 : 6)];
    }),
  [
    [],
    [
      [0, 1],
      [1, 0],
    ],
  ],
);
/** Processes on a circle of waiting. */
const stuck = (pairs: number[][]): number[] => {
  const next = new Map<number, number[]>();
  for (const [a = 0, b = 0] of pairs) next.set(a, [...(next.get(a) ?? []), b]);
  const reach = (from: number) => {
    const seen = new Set<number>(),
      stack = [...(next.get(from) ?? [])];
    while (stack.length) {
      const v = stack.pop() ?? 0;
      if (!seen.has(v)) {
        seen.add(v);
        stack.push(...(next.get(v) ?? []));
      }
    }
    return seen;
  };
  return [...next.keys()].filter((p) => reach(p).has(p)).sort((a, b) => a - b);
};
const safe = (free: number, has: number[], max: number[]): number[] => {
  const order: number[] = [],
    done = new Set<number>();
  let have = free;
  for (let i = 0; i < has.length;) {
    if (!done.has(i) && (max[i] ?? 0) - (has[i] ?? 0) <= have) {
      done.add(i);
      order.push(i);
      have += has[i] ?? 0;
      i = 0;
    } else i += 1;
  }
  return order;
};
const banker = (): [ReturnType<typeof whole>, Gen<number[][]>] => [
  whole(1, 5, 12),
  made(
    "1 to 60 processes, each `[has, max]` with has ≤ max ≤ 30",
    (rng, big) =>
      rng.many(big ? 50 : rng.int(3, 5), () => {
        const has = rng.int(0, big ? 12 : 4);
        return [has, has + rng.int(0, big ? 18 : 6)];
      }),
    [[[2, 2]], [[0, 9]]],
  ),
];
const ops = (rng: Rng, big: boolean) =>
  rng.many(big ? 200 : rng.int(6, 10), () => (rng.next() < 0.52 ? "wait" : "signal"));
const singles = (): Problem[] => [
  one<[number, number, number[]]>(
    "translate",
    "From Page to Frame",
    "easy",
    4,
    ["virtual memory", "addresses"],
    "Memory is cut into pages of `size` bytes. `table[p]` is the frame of page p, or -1 if the page isn't in memory. Return the physical address of the virtual `address`, or -1 for a page fault (also when the page isn't in the table).",
    [
      ["address", "int", whole(0, 6000, 60000)],
      [
        "size",
        "int",
        made("a power of two from 256 to 4096", (r: Rng) => 2 ** r.int(8, 12), [256]),
      ],
      [
        "table",
        "int[]",
        made(
          "1 to 40 frame numbers from -1 to 200",
          (r: Rng, big: boolean) =>
            r.many(big ? 40 : r.int(5, 8), () => (r.next() < 0.2 ? -1 : r.int(0, 60))),
          [[3]],
        ),
      ],
    ],
    "int",
    (a, s, t) => {
      const f = t[Math.floor(a / s)] ?? -1;
      return f < 0 ? -1 : f * s + (a % s);
    },
    [
      "Page = address divided by the size, rounded down. Offset = the remainder.",
      "The offset stays the same in the frame.",
      "frame × size + offset.",
    ],
    "Adding the frame number instead of frame × size.",
  ),
  one<[number, number]>(
    "split-address",
    "Page Number and Offset",
    "easy",
    4,
    ["virtual memory", "bits"],
    "An address is cut into a page number and an offset. Pages have 2^`bits` bytes. Return `[page, offset]`.",
    [
      ["address", "int", whole(0, 50000, 1000000)],
      ["bits", "int", whole(4, 12, 16)],
    ],
    "int[]",
    (a, b) => [a >> b, a & ((1 << b) - 1)],
    [
      "The last `bits` bits are the offset.",
      "Shift right for the page.",
      "A mask of `bits` ones gives the offset.",
    ],
    "Taking the first bits as the offset.",
  ),
  one<[number, number]>(
    "pages-for",
    "Pages for a Program",
    "easy",
    4,
    ["paging", "fragmentation"],
    "A program has `bytes` bytes, a page has `size`. Return `[pages, wasted]`: how many pages it needs, and how many bytes of the last one stay unused.",
    [
      ["bytes", "int", whole(1, 20000, 1000000)],
      [
        "size",
        "int",
        made("a power of two from 512 to 8192", (r: Rng) => 2 ** r.int(9, 13), [512]),
      ],
    ],
    "int[]",
    (b, s) => {
      const p = Math.ceil(b / s);
      return [p, p * s - b];
    },
    ["Round up.", "Wasted = pages × size - bytes.", "That waste is called internal fragmentation."],
    "Rounding down, so that the last bytes have no place.",
  ),
  one<[number, number, number, number]>(
    "tlb",
    "How Much Does the TLB Save?",
    "medium",
    4,
    ["TLB", "average"],
    "Of `total` memory accesses, `hits` find their page in the TLB. A look into the TLB costs `tlb` nanoseconds, an access to memory `memory`. On a hit you pay both once; on a miss, memory twice (page table, then data) and the TLB. Return the time of all accesses together.",
    [
      ["total", "int", whole(10, 100, 100000)],
      ["hits", "int", whole(0, 100, 100000)],
      ["tlb", "int", whole(1, 5, 20)],
      ["memory", "int", whole(50, 120, 200)],
    ],
    "int",
    (n, h, t, m) => n * t + h * m + (n - h) * 2 * m,
    [
      "Every access looks into the TLB.",
      "Hits cost one access to memory, misses two.",
      "Divide by the number of accesses and you have the effective access time.",
    ],
    "Forgetting the TLB's own time on a miss.",
    { fit: ([n, h, t, m]) => [n, Math.min(n, h), t, m] },
  ),
  one<[number[][]]>(
    "deadlock",
    "Are They Stuck?",
    "medium",
    5,
    ["deadlock", "graph"],
    "Each pair `[a, b]` says that process a waits for something that process b holds. Return true if some processes wait for each other in a circle.",
    [["waits", "int[][]", waits]],
    "bool",
    (p) => stuck(p).length > 0,
    [
      "Draw an arrow for each pair.",
      "A deadlock is a circle in this graph.",
      "Depth-first search with three colours finds one in O(n + m).",
    ],
    "Looking only for pairs that wait for each other: circles can be longer.",
  ),
  one<[number[][]]>(
    "deadlock-who",
    "Who Is Stuck in the Circle?",
    "hard",
    5,
    ["deadlock", "graph"],
    "Each pair `[a, b]` says that process a waits for process b. Return, in ascending order, the processes that lie on a circle of waiting (each can reach itself along the arrows).",
    [["waits", "int[][]", waits]],
    "int[]",
    stuck,
    [
      "A process on a circle can reach itself.",
      "Someone who only waits for a circle isn't on it.",
      "Search from each process, or find the strongly connected parts.",
    ],
    "Reporting processes that wait for the circle but aren't part of it.",
  ),
  one<[number, number[][]]>(
    "banker-safe",
    "Is the Bank Safe?",
    "medium",
    5,
    ["banker's algorithm", "deadlock"],
    "`free` units of a resource are free. `processes[i]` is `[has, max]`: what a process holds, and the most it may ever want. A process that can get all it may want finishes and gives everything back. Return true if there's an order in which all can finish.",
    [
      ["free", "int", banker()[0]],
      ["processes", "int[][]", banker()[1]],
    ],
    "bool",
    (f, p) =>
      safe(
        f,
        p.map((r) => r[0] ?? 0),
        p.map((r) => r[1] ?? 0),
      ).length === p.length,
    [
      "Need = max - has.",
      "Find anyone whose need is at most what's free; then more is free.",
      "Repeat until nobody can go on.",
    ],
    "Comparing the max with what's free, and not the need.",
  ),
  one<[number, number[][]]>(
    "banker-order",
    "An Order in Which All Finish",
    "hard",
    5,
    ["banker's algorithm", "deadlock"],
    "`free` units of a resource are free. `processes[i]` is `[has, max]`. Again and again, take the process with the smallest index whose need (max - has) is at most what's free; it finishes and gives back what it has. Return the order, or an empty list if not all can finish.",
    [
      ["free", "int", banker()[0]],
      ["processes", "int[][]", banker()[1]],
    ],
    "int[]",
    (f, p) => {
      const o = safe(
        f,
        p.map((r) => r[0] ?? 0),
        p.map((r) => r[1] ?? 0),
      );
      return o.length === p.length ? o : [];
    },
    [
      "After each one that finishes, look from the front again.",
      "Only `has` comes back, not `max`.",
      "If a whole round finds nobody, it isn't safe.",
    ],
    "Going on from the current index instead of from the front.",
  ),
  one<[number, string[]]>(
    "semaphore",
    "Who Has to Wait?",
    "medium",
    3,
    ["semaphore", "synchronisation"],
    'A semaphore begins with `value`. `calls` are "wait" or "signal", each from a different process. wait takes one if the value is above 0; otherwise its process blocks. signal wakes the process that has blocked longest, or, if nobody is blocked, adds one. Return `[value, blocked]` at the end: the value, and how many are still blocked.',
    [
      ["value", "int", whole(0, 3, 9)],
      ["calls", "string[]", made("1 to 300 calls", ops, [["wait"], ["signal", "wait"]])],
    ],
    "int[]",
    (v, calls) => {
      let b = 0;
      for (const c of calls)
        if (c === "wait") {
          if (v > 0) v -= 1;
          else b += 1;
        } else if (b > 0) b -= 1;
        else v += 1;
      return [v, b];
    },
    [
      "Two numbers are enough: the value and the blocked ones.",
      "signal either wakes somebody or raises the value, never both.",
      "The value and the blocked ones are never both above 0.",
    ],
    "Raising the value and waking somebody at the same time.",
  ),
  one<[number, string[]]>(
    "semaphore-most",
    "The Longest Queue at the Semaphore",
    "medium",
    3,
    ["semaphore", "synchronisation"],
    'A semaphore begins with `value`. `calls` are "wait" or "signal". wait takes one if the value is above 0, otherwise its process blocks; signal wakes one that\'s blocked, or adds one if there\'s none. Return the largest number of processes that are blocked at the same time.',
    [
      ["value", "int", whole(0, 3, 9)],
      ["calls", "string[]", made("1 to 300 calls", ops, [["wait"], ["signal", "wait"]])],
    ],
    "int",
    (v, calls) => {
      let b = 0,
        most = 0;
      for (const c of calls) {
        if (c === "wait") {
          if (v > 0) v -= 1;
          else b += 1;
        } else if (b > 0) b -= 1;
        else v += 1;
        most = Math.max(most, b);
      }
      return most;
    },
    [
      "Simulate the value and the number of blocked ones.",
      "Keep the largest number of blocked ones.",
      "Update it after every call.",
    ],
    "Looking only at the end.",
  ),
  one<[number, string[]]>(
    "buffer",
    "Producer and Consumer",
    "medium",
    3,
    ["producer consumer", "simulation"],
    'A buffer has `size` places. `steps` are "put" or "take". A put with a full buffer and a take with an empty one must wait: such a step is skipped here. Return `[skipped puts, skipped takes, items left]`.',
    [
      ["size", "int", whole(1, 3, 20)],
      [
        "steps",
        "string[]",
        made(
          "1 to 300 steps",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(7, 11), () => (r.next() < 0.55 ? "put" : "take")),
          [["take"], ["put", "put"]],
        ),
      ],
    ],
    "int[]",
    (size, steps) => {
      let n = 0,
        p = 0,
        t = 0;
      for (const s of steps)
        if (s === "put") {
          if (n < size) n += 1;
          else p += 1;
        } else if (n > 0) n -= 1;
        else t += 1;
      return [p, t, n];
    },
    [
      "One counter for the items in the buffer.",
      "Two more for the skipped steps.",
      "In a real system two semaphores do this: free places, and items.",
    ],
    "Letting the counter go below 0 or above the size.",
  ),
  one<[string[]]>(
    "race",
    "The Lost Update",
    "medium",
    3,
    ["race condition", "threads"],
    'Two threads, A and B, raise a shared counter that begins at 0. `steps` are "A read", "A write", "B read", "B write": read copies the counter into the thread\'s own memory, write stores that copy plus 1. A write before any read stores 1. Return the counter at the end.',
    [
      [
        "steps",
        "string[]",
        made(
          "1 to 200 steps",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 150 : r.int(6, 9),
              () => `${r.pick(["A", "B"])} ${r.pick(["read", "write"])}`,
            ),
          [["A write"], ["A read", "B read", "A write", "B write"]],
        ),
      ],
    ],
    "int",
    (steps) => {
      const own: Record<string, number> = { A: 0, B: 0 };
      let c = 0;
      for (const s of steps) {
        const [who = "A", what] = s.split(" ");
        if (what === "read") own[who] = c;
        else c = (own[who] ?? 0) + 1;
      }
      return c;
    },
    [
      "Each thread has a copy of its own.",
      "A write uses the old copy, whatever has happened since.",
      "That's how two raises can count as one.",
    ],
    "Adding 1 to the shared counter in a write.",
  ),
  one<[number, number]>(
    "forks",
    "How Many Processes?",
    "medium",
    1,
    ["fork", "processes"],
    'A program calls fork() `forks` times, one after the other. Then every process that exists prints "hi" `prints` times. Return `[new processes, lines printed]`.',
    [
      ["forks", "int", whole(1, 5, 12)],
      ["prints", "int", whole(1, 3, 5)],
    ],
    "int[]",
    (f, p) => [2 ** f - 1, 2 ** f * p],
    [
      "Each fork is called by every process that exists.",
      "So their number doubles.",
      "The first process isn't a new one.",
    ],
    "Adding one process for each fork.",
  ),
  one<[string]>(
    "fork-tree",
    "Forks in an if",
    "hard",
    1,
    ["fork", "processes"],
    "A program is a text of the letters `a`, `c` and `p`, run from left to right: `a` means every process forks; `c` means only processes that got 0 from their last fork (children) fork; `p` means only processes that didn't get 0 (parents, and those that never forked) fork. After a fork the new process got 0 and the old one didn't. Return how many processes there are at the end.",
    [
      [
        "program",
        "string",
        made(
          "1 to 25 letters",
          (r: Rng, big: boolean) =>
            r.many(big ? 25 : r.int(2, 5), () => r.pick(["a", "c", "p"])).join(""),
          ["a", "c"],
        ),
      ],
    ],
    "int",
    (s) => {
      let kids = 0,
        rest = 1;
      for (const x of s) {
        const fork = x === "a" ? kids + rest : x === "c" ? kids : rest;
        const stayK = x === "p" ? kids : 0,
          stayR = x === "c" ? rest : 0;
        kids = stayK + fork;
        rest = stayR + fork;
      }
      return kids + rest;
    },
    [
      "Count two kinds of process: last got 0, or not.",
      "A fork makes one of each kind from its caller.",
      "Those that don't fork stay what they are.",
    ],
    "Keeping only one number, though the two kinds behave differently.",
  ),
  one<[number[], number]>(
    "states",
    "How Many Can Run?",
    "easy",
    1,
    ["process states", "threads"],
    "`busy[i]` is how many of its 10 units of time process i really computes; the rest it waits for input. The processor has `cores` cores. Return the smallest number of units in which all the computing can be done, if the work can be split freely over the cores (rounded up).",
    [
      [
        "busy",
        "int[]",
        made(
          "1 to 200 numbers from 0 to 10",
          (r: Rng, big: boolean) => r.many(big ? 200 : r.int(4, 7), () => r.int(0, 10)),
          [[0], [10]],
        ),
      ],
      ["cores", "int", whole(1, 4, 64)],
    ],
    "int",
    (b, c) => Math.ceil(sum(b) / c),
    ["Add up the computing.", "Divide by the cores.", "Round up."],
    "Counting the waiting as work.",
  ),
  one<[number, number, number]>(
    "inode",
    "Blocks of a File",
    "hard",
    6,
    ["file systems", "inode"],
    "A file of `bytes` bytes is stored in blocks of `block` bytes. Its inode names `direct` blocks itself; for more, it points to one block full of block numbers of 4 bytes each, and for still more to a block of such blocks (double indirect). Return how many blocks are used in all, those with block numbers included. The file always fits.",
    [
      ["bytes", "int", whole(1, 60000, 4000000)],
      [
        "block",
        "int",
        made("a power of two from 512 to 4096", (r: Rng) => 2 ** r.int(9, 12), [512]),
      ],
      ["direct", "int", whole(4, 12)],
    ],
    "int",
    (bytes, block, direct) => {
      const data = Math.ceil(bytes / block),
        per = block / 4;
      let more = 0,
        left = data - direct;
      if (left > 0) {
        more += 1;
        left -= per;
      }
      if (left > 0) more += 1 + Math.ceil(left / per);
      return data + more;
    },
    [
      "First the data blocks: bytes / block, rounded up.",
      "Beyond the direct ones you need one block with numbers; it names block / 4 others.",
      "Beyond those: one block for the double level, and one for each block / 4 data blocks.",
    ],
    "Forgetting that blocks with numbers take room as well.",
  ),
  one<[number]>(
    "mode",
    "Read the Permissions",
    "easy",
    6,
    ["permissions", "bits"],
    '`mode` is a file\'s permission number as chmod takes it, with three digits from 0 to 7, for example 754. Return it as `ls -l` shows it: "rwxr-xr--".',
    [
      [
        "mode",
        "int",
        made(
          "three digits from 0 to 7, for example 640 or 7 (which is 007)",
          (r: Rng) => r.int(0, 7) * 100 + r.int(0, 7) * 10 + r.int(0, 7),
          [0, 777],
        ),
      ],
    ],
    "string",
    (m) =>
      [Math.floor(m / 100), Math.floor(m / 10) % 10, m % 10]
        .map((d) => (d & 4 ? "r" : "-") + (d & 2 ? "w" : "-") + (d & 1 ? "x" : "-"))
        .join(""),
    [
      "One digit each for the owner, the group and the others.",
      "4 is read, 2 is write, 1 is run.",
      "Test each bit with &.",
    ],
    "Turning the whole number into bits instead of each digit.",
  ),
  one<[string]>(
    "mode-back",
    "Permissions as a Number",
    "easy",
    6,
    ["permissions", "bits"],
    '`text` holds nine characters such as "rw-r-----". Return the number chmod takes for it (640 here).',
    [
      [
        "text",
        "string",
        made(
          "nine characters: r, w, x or -",
          (r: Rng) =>
            "rwxrwxrwx"
              .split("")
              .map((c) => (r.next() < 0.6 ? c : "-"))
              .join(""),
          ["---------", "rwxrwxrwx"],
        ),
      ],
    ],
    "int",
    (t) =>
      [0, 3, 6].reduce(
        (n, i) =>
          n * 10 + (t[i] !== "-" ? 4 : 0) + (t[i + 1] !== "-" ? 2 : 0) + (t[i + 2] !== "-" ? 1 : 0),
        0,
      ),
    ["Three groups of three.", "r counts 4, w counts 2, x counts 1.", "Join the three digits."],
    "Reading the nine places as one binary number.",
  ),
  one<[string]>(
    "path",
    "Where Does the Path Lead?",
    "medium",
    6,
    ["paths", "stack"],
    '`path` is an absolute path that may hold `.`, `..` and several slashes in a row. Return the shortest form: no `.`, no `..`, one slash between names, none at the end (only the root is "/"). Going up from the root stays there.',
    [
      [
        "path",
        "string",
        made(
          "1 to 300 characters",
          (r: Rng, big: boolean) =>
            "/" +
            r
              .many(big ? 60 : r.int(4, 7), () =>
                r.pick(["home", "etc", "..", ".", "var", "log", "", "asha"]),
              )
              .join("/"),
          ["/", "/../a/"],
        ),
      ],
    ],
    "string",
    (p) => {
      const s: string[] = [];
      for (const x of p.split("/"))
        if (x === "..") s.pop();
        else if (x && x !== ".") s.push(x);
      return "/" + s.join("/");
    },
    [
      "Cut at the slashes.",
      "A name goes on the pile, `..` takes one off.",
      "Nothing and `.` change nothing.",
    ],
    "Taking from an empty pile at the root.",
  ),
  one<[number[], number]>(
    "bitmap",
    "Room for a File",
    "medium",
    6,
    ["free space", "bitmap"],
    "`used[i]` is 1 if block i of the disk is taken and 0 if it's free. Return the first block of the first row of `need` free neighbours, or -1.",
    [
      [
        "used",
        "int[]",
        made(
          "1 to 1,000 numbers, 0 or 1",
          (r: Rng, big: boolean) =>
            r.many(big ? 900 : r.int(9, 13), () => (r.next() < 0.4 ? 1 : 0)),
          [[0], [1]],
        ),
      ],
      ["need", "int", whole(1, 4, 12)],
    ],
    "int",
    (u, k) => {
      let n = 0;
      for (let i = 0; i < u.length; i += 1) {
        n = u[i] ? 0 : n + 1;
        if (n === k) return i - k + 1;
      }
      return -1;
    },
    [
      "Count free neighbours in a row.",
      "A taken block sets the count back to 0.",
      "When the count reaches the need, the row began need - 1 blocks earlier.",
    ],
    "Returning the last block of the row.",
  ),
  one<[number]>(
    "buddy",
    "The Buddy System",
    "easy",
    4,
    ["memory", "powers of two"],
    "The buddy system only gives away blocks whose size is a power of two, and at least 32 bytes. A program asks for `bytes`. Return `[block, wasted]`.",
    [["bytes", "int", whole(1, 900, 1000000)]],
    "int[]",
    (b) => {
      let s = 32;
      while (s < b) s *= 2;
      return [s, s - b];
    },
    [
      "Begin with 32 and double.",
      "Stop at the first size that's large enough.",
      "Wasted = block - bytes.",
    ],
    "Doubling once more when the size fits exactly.",
  ),
  one<[number[], number]>(
    "working-set",
    "The Working Set",
    "medium",
    4,
    ["virtual memory", "sliding window"],
    "A program uses the pages in `pages`, one after the other. Its working set at a moment is the set of different pages among the last `window` uses. Return the size of the largest working set.",
    [
      ["pages", "int[]", pagesGen],
      ["window", "int", whole(2, 5, 50)],
    ],
    "int",
    (p, w) => Math.max(...p.map((_, i) => new Set(p.slice(Math.max(0, i - w + 1), i + 1)).size)),
    [
      "A window of the last uses slides along.",
      "Count each page in the window; a count of 0 leaves the set.",
      "The answer says how many frames this program needs.",
    ],
    "Making a new set for every place when the list is long.",
  ),
  one<[number[], number, number]>(
    "belady",
    "More Memory, More Faults?",
    "hard",
    4,
    ["page replacement", "FIFO"],
    "With first in, first out, more memory can mean more page faults (Bélády's anomaly). A program uses the pages in `pages`. Return the number of faults with `small` frames minus the number with `large` frames. A negative answer is the anomaly.",
    [
      ["pages", "int[]", pagesGen],
      ["small", "int", whole(1, 3, 6)],
      ["large", "int", whole(2, 5, 9)],
    ],
    "int",
    (p, a, b) => {
      const f = PAGERS[0]?.victim ?? (() => 0);
      return paging(p, a, f).faults - paging(p, b, f).faults;
    },
    [
      "Write one function that counts the faults for any number of frames.",
      "Call it twice.",
      "Try 1 2 3 4 1 2 5 1 2 3 4 5 with 3 and 4 frames.",
    ],
    "Expecting that the answer can't be negative.",
    {
      fit: ([p, a, b]) => [p, a, Math.max(a + 1, b)],
      first: [[[1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 3, 4]],
    },
  ),
  one<[number[][]]>(
    "aging",
    "Nobody Waits Forever",
    "hard",
    2,
    ["scheduling", "ageing"],
    "`jobs[i]` is `[priority, need]`, and all have arrived. Again and again, the waiting job with the smallest priority number runs to its end (of equal ones, the smaller index). After each job, the priority number of everyone still waiting goes down by 1. Return the order of the jobs.",
    [
      [
        "jobs",
        "int[][]",
        made(
          "1 to 100 jobs `[priority, need]`, priority from 1 to 40, need from 1 to 9",
          (r: Rng, big: boolean) =>
            r.many(big ? 90 : r.int(4, 6), () => [r.int(1, big ? 40 : 9), r.int(1, 9)]),
          [[[1, 1]]],
        ),
      ],
    ],
    "int[]",
    (jobs) => {
      const p = jobs.map((j) => j[0] ?? 0),
        left = new Set(range(jobs.length)),
        out: number[] = [];
      while (left.size) {
        const i = [...left].reduce((a, b) => ((p[b] ?? 0) < (p[a] ?? 0) ? b : a));
        left.delete(i);
        out.push(i);
        for (const j of left) p[j] = (p[j] ?? 0) - 1;
      }
      return out;
    },
    [
      "Do all who wait really change their order?",
      "If everybody's number goes down by the same, who overtakes whom?",
      "So a sort by (priority, index) gives the same order. Ageing only helps against jobs that arrive later.",
    ],
    "Simulating with a slow search when a sort is enough.",
  ),
];

export const OS_FAMILIES: Family[] = [
  family("os", "Schedulers", scheduling),
  family("os", "Page replacement", pages),
  family("os", "Disk arms", disks),
  family("os", "Finding a hole in memory", memory),
  family("os", "Processes, locks, memory and files", singles),
];
