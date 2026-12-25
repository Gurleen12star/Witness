/** The algorithms of an operating systems course, each told step by step. */

export type Job = { name: string; arrival: number; burst: number; priority: number };
export type CpuRule = "fcfs" | "sjf" | "srtf" | "priority" | "rr";
export type OsStep = {
  title: string;
  text: string;
  ask?: { question: string; options: string[]; why: string };
};
export type CpuStep = OsStep & {
  time: number;
  /** Who runs until `until`; null while nobody can. */
  running: string | null;
  until: number;
  queue: string[];
  left: Record<string, number>;
  done: string[];
};
export type CpuRow = Job & {
  finish: number;
  turnaround: number;
  waiting: number;
  response: number;
};
export type CpuRun = {
  steps: CpuStep[];
  gantt: { name: string | null; from: number; to: number }[];
  rows: CpuRow[];
  average: { turnaround: number; waiting: number; response: number };
  switches: number;
};
export const CPU_RULES: Record<CpuRule, { name: string; idea: string }> = {
  fcfs: {
    name: "First come, first served",
    idea: "Whoever arrived first runs to the end. Simple, but one long job holds up all the short ones: the convoy effect.",
  },
  sjf: {
    name: "Shortest job first",
    idea: "When the CPU is free, the shortest waiting job runs to the end. The lowest average waiting time of all rules that don't interrupt.",
  },
  srtf: {
    name: "Shortest remaining time first",
    idea: "At every arrival the job with the least work left gets the CPU, even if another is running. A long job can starve.",
  },
  priority: {
    name: "Priority, not interrupted",
    idea: "When the CPU is free, the job with the smallest priority number runs to the end. Ageing helps jobs that wait too long.",
  },
  rr: {
    name: "Round robin",
    idea: "Everybody gets a slice of time, the quantum, then goes to the back of the queue. Fair, and quick to respond.",
  },
};

/** Runs the jobs by a rule. Equal ones go by arrival, then by their place in the table. */
export function runCpu(jobs: readonly Job[], rule: CpuRule, quantum = 2): CpuRun {
  const all = jobs.map((job, at) => ({ ...job, at, left: job.burst, first: -1, finish: 0 }));
  type Live = (typeof all)[number];
  const steps: CpuStep[] = [];
  const gantt: CpuRun["gantt"] = [];
  const done: string[] = [];
  const queue: Live[] = [];
  const waiting = [...all].sort((a, b) => a.arrival - b.arrival || a.at - b.at);
  let time = 0;
  const arrive = () => {
    const came: Live[] = [];
    while (waiting[0] && waiting[0].arrival <= time) {
      const job = waiting.shift();
      if (job) {
        queue.push(job);
        came.push(job);
      }
    }
    return came;
  };
  const key: Record<CpuRule, (job: Live) => number> = {
    fcfs: (job) => job.arrival,
    sjf: (job) => job.burst,
    srtf: (job) => job.left,
    priority: (job) => job.priority,
    rr: () => 0,
  };
  const pick = (): Live | undefined => {
    if (rule === "rr") return queue.shift();
    const best = [...queue].sort(
      (a, b) => key[rule](a) - key[rule](b) || a.arrival - b.arrival || a.at - b.at,
    )[0];
    if (best) queue.splice(queue.indexOf(best), 1);
    return best;
  };
  const why = (job: Live, others: Live[]): string => {
    if (!others.length) return `${job.name} is the only one that's ready.`;
    const list = (of: (job: Live) => number) =>
      [job, ...others].map((one) => `${one.name} ${String(of(one))}`).join(", ");
    return {
      fcfs: `${job.name} arrived first: at ${String(job.arrival)}.`,
      sjf: `Bursts of those waiting: ${list((one) => one.burst)}. ${job.name} is the shortest.`,
      srtf: `Work left: ${list((one) => one.left)}. ${job.name} has the least.`,
      priority: `Priorities: ${list((one) => one.priority)}. The smallest number wins: ${job.name}.`,
      rr: `${job.name} is at the front of the queue. Behind it: ${others.map((one) => one.name).join(", ")}.`,
    }[rule];
  };
  arrive();
  let last: string | null = null;
  let switches = 0;
  for (let guard = 0; guard < 2000 && done.length < all.length; guard += 1) {
    const others = [...queue];
    const job = pick();
    if (!job) {
      const next = waiting[0]?.arrival ?? time;
      gantt.push({ name: null, from: time, to: next });
      steps.push({
        time,
        running: null,
        until: next,
        queue: [],
        left: Object.fromEntries(all.map((one) => [one.name, one.left])),
        done: [...done],
        title: `Nobody is ready: the CPU waits until ${String(next)}`,
        text: "No job has arrived yet that still has work. The CPU is idle, and that counts as lost time.",
      });
      time = next;
      arrive();
      continue;
    }
    const rest = others.filter((one) => one !== job);
    if (last !== null && last !== job.name) switches += 1;
    last = job.name;
    if (job.first < 0) job.first = time;
    let run = job.left;
    if (rule === "rr") run = Math.min(quantum, job.left);
    if (rule === "srtf") {
      // Runs until it's done or somebody with less work arrives.
      const rival = waiting.find(
        (one) => one.arrival < time + job.left && one.left < job.left - (one.arrival - time),
      );
      if (rival) run = rival.arrival - time;
    }
    const from = time;
    time += run;
    job.left -= run;
    const gone = gantt.at(-1);
    if (gone && gone.name === job.name && gone.to === from) gone.to = time;
    else gantt.push({ name: job.name, from, to: time });
    // Those who arrive during the slice stand in the queue before the one that's sent back.
    const came = arrive();
    const over = job.left === 0;
    if (over) {
      job.finish = time;
      done.push(job.name);
    } else queue.push(job);
    steps.push({
      time: from,
      running: job.name,
      until: time,
      queue: queue.map((one) => one.name),
      left: Object.fromEntries(all.map((one) => [one.name, one.left])),
      done: [...done],
      title: `From ${String(from)} to ${String(time)}: ${job.name}`,
      text: `${why(job, rest)} It runs for ${String(run)}. ${
        over
          ? `${job.name} is finished at ${String(time)}.`
          : rule === "rr"
            ? `Its slice is used up, ${String(job.left)} is left, so it goes to the back of the queue.`
            : `Somebody with less work has arrived, so it's interrupted with ${String(job.left)} left.`
      }${came.length ? ` Meanwhile ${came.map((one) => one.name).join(" and ")} arrived.` : ""}`,
      ...(steps.length === 1 && rest.length
        ? {
            ask: {
              question: `At ${String(from)} several jobs were ready. Why did ${job.name} get the CPU?`,
              options: {
                fcfs: [
                  "It arrived first",
                  "It's the shortest",
                  "It has the lowest priority number",
                ],
                sjf: ["Its burst is the shortest", "It arrived last", "It waited longest"],
                srtf: ["It has the least work left", "It arrived first", "It ran before"],
                priority: [
                  "It has the smallest priority number",
                  "It's the shortest",
                  "It arrived first",
                ],
                rr: [
                  "It was at the front of the queue",
                  "It's the shortest",
                  "It has the smallest number",
                ],
              }[rule],
              why: CPU_RULES[rule].idea,
            },
          }
        : {}),
    });
  }
  const rows = all.map(({ name, arrival, burst, priority, finish, first }) => ({
    name,
    arrival,
    burst,
    priority,
    finish,
    turnaround: finish - arrival,
    waiting: finish - arrival - burst,
    response: first - arrival,
  }));
  const mean = (of: (row: CpuRow) => number) =>
    rows.length ? rows.reduce((sum, row) => sum + of(row), 0) / rows.length : 0;
  return {
    steps,
    gantt,
    rows,
    switches,
    average: {
      turnaround: mean((row) => row.turnaround),
      waiting: mean((row) => row.waiting),
      response: mean((row) => row.response),
    },
  };
}

/* ------------------------------------------------------------------------------- Pages */
export type PageRule = "fifo" | "lru" | "lfu" | "optimal" | "clock";
export const PAGE_RULES: Record<PageRule, { name: string; idea: string }> = {
  fifo: {
    name: "FIFO",
    idea: "The page that came in first goes first, however often it's used. More frames can even give more faults: Belady's anomaly.",
  },
  lru: {
    name: "LRU, least recently used",
    idea: "The page that wasn't used for the longest time goes. What was used lately will probably be used again.",
  },
  lfu: {
    name: "LFU, least frequently used",
    idea: "The page that was used the fewest times goes; among equals, the one that came in first. A page that was busy long ago can stay for ever.",
  },
  optimal: {
    name: "Optimal",
    idea: "The page that's needed latest in the future goes. Nobody knows the future, so it's only a measure for the others.",
  },
  clock: {
    name: "Clock, second chance",
    idea: "Pages stand in a circle, each with a bit that's set when it's used. The hand clears set bits and takes the first page without one.",
  },
};
export type PageStep = OsStep & {
  page: number;
  frames: (number | null)[];
  hit: boolean;
  /** The frame that changed or was used. */
  frame: number;
  out: number | null;
  bits?: boolean[];
  hand?: number;
};
export function runPages(
  pages: readonly number[],
  size: number,
  rule: PageRule,
): { steps: PageStep[]; faults: number; hits: number } {
  const frames: (number | null)[] = Array.from({ length: size }, () => null);
  const came: number[] = Array.from({ length: size }, () => -1);
  const used: number[] = Array.from({ length: size }, () => -1);
  const often: number[] = Array.from({ length: size }, () => 0);
  const bits: boolean[] = Array.from({ length: size }, () => false);
  let hand = 0;
  const steps: PageStep[] = [];
  let faults = 0;
  let asked = false;
  pages.forEach((page, at) => {
    const seat = frames.indexOf(page);
    const extra = () => (rule === "clock" ? { bits: [...bits], hand } : {});
    if (seat >= 0) {
      used[seat] = at;
      often[seat] = (often[seat] ?? 0) + 1;
      bits[seat] = true;
      steps.push({
        page,
        frames: [...frames],
        hit: true,
        frame: seat,
        out: null,
        title: `Page ${String(page)}: hit`,
        text: `Page ${String(page)} is in frame ${String(seat + 1)} already. No disk is needed.${rule === "lru" ? " LRU notes that it was just used." : rule === "clock" ? " Its bit is set." : rule === "fifo" ? " FIFO doesn't care: its age stays the same." : ""}`,
        ...extra(),
      });
      return;
    }
    faults += 1;
    let target = frames.indexOf(null);
    let why = "A frame is still free.";
    if (target < 0) {
      if (rule === "fifo") {
        target = came.indexOf(Math.min(...came));
        why = `Page ${String(frames[target])} has been here longest, so it goes.`;
      } else if (rule === "lru") {
        target = used.indexOf(Math.min(...used));
        why = `Page ${String(frames[target])} wasn't used since step ${String((used[target] ?? 0) + 1)}, longer than the others. It goes.`;
      } else if (rule === "lfu") {
        const least = Math.min(...often);
        const seats = often.flatMap((n, i) => (n === least ? [i] : []));
        target = seats.reduce((a, b) => ((came[b] ?? 0) < (came[a] ?? 0) ? b : a));
        why = `Page ${String(frames[target])} was used ${least === 1 ? "once" : `${String(least)} times`}, ${seats.length > 1 ? "like others, but it came in first" : "less often than the others"}. It goes.`;
      } else if (rule === "optimal") {
        const next = frames.map((one) => {
          const found = pages.indexOf(one ?? -1, at + 1);
          return found < 0 ? Infinity : found;
        });
        target = next.indexOf(Math.max(...next));
        why =
          next[target] === Infinity
            ? `Page ${String(frames[target])} is never needed again, so it goes.`
            : `Page ${String(frames[target])} is needed again only at step ${String((next[target] ?? 0) + 1)}, later than the others. It goes.`;
      } else {
        const passed: number[] = [];
        while (bits[hand]) {
          bits[hand] = false;
          passed.push(frames[hand] ?? 0);
          hand = (hand + 1) % size;
        }
        target = hand;
        why = `${passed.length ? `The hand passes ${passed.map((one) => `page ${String(one)}`).join(", ")} and clears the bit: a second chance. ` : ""}Page ${String(frames[target])} has no bit set, so it goes.`;
      }
    }
    const out = frames[target] ?? null;
    frames[target] = page;
    came[target] = at;
    used[target] = at;
    often[target] = 1;
    bits[target] = true;
    if (rule === "clock") hand = (target + 1) % size;
    const question: PageStep["ask"] =
      out !== null && !asked
        ? {
            question: `The frames were full. Why did page ${String(out)} have to go?`,
            options: {
              fifo: ["It came in first", "It was used least often", "It has the smallest number"],
              lru: [
                "It wasn't used for the longest time",
                "It came in first",
                "It has the largest number",
              ],
              lfu: ["It was used the fewest times", "It came in last", "It has the largest number"],
              optimal: [
                "It's needed latest, or never again",
                "It came in first",
                "It was used last",
              ],
              clock: [
                "It was the first one without its bit set",
                "It came in last",
                "It has the smallest number",
              ],
            }[rule],
            why: PAGE_RULES[rule].idea,
          }
        : undefined;
    if (question) asked = true;
    steps.push({
      page,
      frames: [...frames],
      hit: false,
      frame: target,
      out,
      title: `Page ${String(page)}: page fault ${String(faults)}`,
      text: `Page ${String(page)} isn't in memory, so it's read from the disk. ${why}`,
      ...(question ? { ask: question } : {}),
      ...extra(),
    });
  });
  return { steps, faults, hits: pages.length - faults };
}

/* ------------------------------------------------------------------------------- Disk */
export type DiskRule = "fcfs" | "sstf" | "scan" | "cscan" | "look" | "clook";
export const DISK_RULES: Record<DiskRule, { name: string; idea: string }> = {
  fcfs: { name: "FCFS", idea: "In the order they came. Fair, but the arm runs to and fro." },
  sstf: {
    name: "SSTF, shortest seek first",
    idea: "Always the nearest request. Little movement, but far ones may starve.",
  },
  scan: {
    name: "SCAN, the lift",
    idea: "To the end of the disk, then back, serving on the way, like a lift.",
  },
  cscan: {
    name: "C-SCAN",
    idea: "Serves in one direction only, then jumps back to the start. Everybody waits about the same.",
  },
  look: {
    name: "LOOK",
    idea: "Like SCAN, but turns at the last request instead of the end of the disk.",
  },
  clook: { name: "C-LOOK", idea: "Like C-SCAN, but jumps from the last request to the first one." },
};
export type DiskStep = OsStep & { from: number; to: number; total: number; served: boolean };
/** Moves the arm upwards first, as most books do. */
export function runDisk(
  requests: readonly number[],
  head: number,
  size: number,
  rule: DiskRule,
): { steps: DiskStep[]; total: number } {
  const up = requests.filter((one) => one >= head).sort((a, b) => a - b);
  const down = requests.filter((one) => one < head).sort((a, b) => b - a);
  const back = [...down].reverse();
  const last = size - 1;
  const stop = (to: number, served = true) => ({ to, served });
  const near = (): { to: number; served: boolean }[] => {
    const left = [...requests];
    const out: { to: number; served: boolean }[] = [];
    let here = head;
    while (left.length) {
      const next = left.reduce((best, one) =>
        Math.abs(one - here) < Math.abs(best - here) ? one : best,
      );
      left.splice(left.indexOf(next), 1);
      out.push(stop(next));
      here = next;
    }
    return out;
  };
  const way = {
    fcfs: () => requests.map((one) => stop(one)),
    sstf: near,
    scan: () => [
      ...up.map((one) => stop(one)),
      ...(down.length && up.at(-1) !== last ? [stop(last, false)] : []),
      ...down.map((one) => stop(one)),
    ],
    cscan: () => [
      ...up.map((one) => stop(one)),
      ...(back.length
        ? [
            ...(up.at(-1) !== last ? [stop(last, false)] : []),
            ...(back[0] !== 0 ? [stop(0, false)] : []),
          ]
        : []),
      ...back.map((one) => stop(one)),
    ],
    look: () => [...up, ...down].map((one) => stop(one)),
    clook: () => [...up, ...back].map((one) => stop(one)),
  }[rule]();
  let here = head;
  let total = 0;
  const steps = way.map(({ to, served }, i): DiskStep => {
    const from = here;
    const moved = Math.abs(to - from);
    total += moved;
    here = to;
    return {
      from,
      to,
      total,
      served,
      title: served ? `Track ${String(to)}` : `To track ${String(to)}, with no request there`,
      text: `The arm moves from ${String(from)} to ${String(to)}: |${String(to)} − ${String(from)}| = ${String(moved)} tracks. Together ${String(total)}.${
        i === 0
          ? ` ${DISK_RULES[rule].idea}`
          : served
            ? ""
            : " That's what this rule does, even with nothing to fetch."
      }`,
      ...(i === 1
        ? {
            ask: {
              question: "What do these rules try to make small?",
              options: [
                "The way the arm travels",
                "The number of requests",
                "The size of the files",
              ],
              why: "Moving the arm takes milliseconds, reading a sector far less. On an SSD there's no arm, and the question goes away.",
            },
          }
        : {}),
    };
  });
  return { steps, total };
}

/* ------------------------------------------------------------------------------- Deadlock */
export type BankerStep = OsStep & { process: number | null; work: number[]; finished: boolean[] };
/** The banker's algorithm: is there an order in which everybody can finish? */
export function runBanker(
  available: readonly number[],
  max: readonly (readonly number[])[],
  held: readonly (readonly number[])[],
): { safe: boolean; order: number[]; need: number[][]; steps: BankerStep[] } {
  const need = max.map((row, i) => row.map((value, j) => value - (held[i]?.[j] ?? 0)));
  const work = [...available];
  const finished = max.map(() => false);
  const order: number[] = [];
  const steps: BankerStep[] = [];
  const tuple = (row: readonly number[]) => `(${row.join(", ")})`;
  for (let round = 0; round < max.length; round += 1) {
    const tried: string[] = [];
    const next = need.findIndex((row, i) => {
      if (finished[i]) return false;
      const fits = row.every((value, j) => value <= (work[j] ?? 0));
      if (!fits) tried.push(`P${String(i)} needs ${tuple(row)}`);
      return fits;
    });
    if (next < 0) break;
    const free = tuple(work);
    held[next]?.forEach((value, j) => {
      work[j] = (work[j] ?? 0) + value;
    });
    finished[next] = true;
    order.push(next);
    steps.push({
      process: next,
      work: [...work],
      finished: [...finished],
      title: `P${String(next)} can finish`,
      text: `Free: ${free}. ${tried.length ? `${tried.join("; ")}: too much for now. ` : ""}P${String(next)} still needs ${tuple(need[next] ?? [])}, and that's there. It finishes and gives back ${tuple(held[next] ?? [])}, so now ${tuple(work)} is free.`,
      ...(round === 0
        ? {
            ask: {
              question: "What does a process give back when it finishes?",
              options: ["Everything it holds", "Only what it needed last", "Its maximum"],
              why: "It returns its whole allocation. That's why the free amount can only grow from step to step.",
            },
          }
        : {}),
    });
  }
  const safe = order.length === max.length;
  steps.push({
    process: null,
    work: [...work],
    finished: [...finished],
    title: safe ? "Safe" : "Unsafe",
    text: safe
      ? `Everybody can finish in the order ${order.map((one) => `P${String(one)}`).join(", ")}. A deadlock can't happen from here.`
      : `With ${tuple(work)} free, none of the others can get all it may still ask for: ${need.flatMap((row, i) => (finished[i] ? [] : [`P${String(i)} needs ${tuple(row)}`])).join("; ")}. A deadlock is possible, so the system wouldn't grant the last request.`,
  });
  return { safe, order, need, steps };
}

/* ------------------------------------------------------------- Producers and consumers */
/** One line of a thread's loop, and what it does to the shared things. */
export const SYNC_LINES = {
  producer: ["wait(empty)", "wait(mutex)", "buffer[in] = item", "signal(mutex)", "signal(full)"],
  consumer: ["wait(full)", "wait(mutex)", "item = buffer[out]", "signal(mutex)", "signal(empty)"],
} as const;
export type SyncThread = {
  name: string;
  kind: "producer" | "consumer";
  /** The line it runs next. */
  line: number;
  /** The semaphore it sleeps at. */
  waits: "empty" | "full" | "mutex" | null;
  made: number;
};
export type SyncState = {
  size: number;
  mutex: number;
  empty: number;
  full: number;
  useMutex: boolean;
  buffer: (string | null)[];
  in: number;
  out: number;
  threads: SyncThread[];
  taken: string[];
  lost: string[];
  /** What just happened, in words. */
  says: string;
  tone: "ok" | "sleep" | "bad";
};
export function startSync(size: number, useMutex = true): SyncState {
  const thread = (name: string, kind: SyncThread["kind"]): SyncThread => ({
    name,
    kind,
    line: 0,
    waits: null,
    made: 0,
  });
  return {
    size,
    mutex: 1,
    empty: size,
    full: 0,
    useMutex,
    buffer: Array.from({ length: size }, () => null),
    in: 0,
    out: 0,
    threads: [thread("P1", "producer"), thread("P2", "producer"), thread("C1", "consumer")],
    taken: [],
    lost: [],
    says: "Nobody has run yet. The buffer is empty, so “empty” counts all places and “full” none.",
    tone: "ok",
  };
}
/** Whether a thread is between its two mutex lines. */
export const insideSync = (thread: SyncThread) => thread.line === 2 || thread.line === 3;

/** Lets one thread run its next line, as a scheduler might at any moment. */
export function stepSync(state: SyncState, name: string): SyncState {
  const next: SyncState = {
    ...state,
    buffer: [...state.buffer],
    threads: state.threads.map((thread) => ({ ...thread })),
    taken: [...state.taken],
    lost: [...state.lost],
    tone: "ok",
  };
  const me = next.threads.find((thread) => thread.name === name);
  if (!me) return state;
  const line = SYNC_LINES[me.kind][me.line] ?? "";
  const down = (what: "empty" | "full" | "mutex", why: string) => {
    if (next[what] === 0) {
      me.waits = what;
      next.tone = "sleep";
      next.says = `${name}: ${line}. “${what}” is 0, so ${name} goes to sleep here. ${why}`;
      return;
    }
    next[what] -= 1;
    me.waits = null;
    me.line += 1;
    next.says = `${name}: ${line}. “${what}” goes down to ${String(next[what])}, and ${name} goes on.`;
  };
  const up = (what: "empty" | "full" | "mutex") => {
    next[what] += 1;
    const sleeper = next.threads.find((thread) => thread.waits === what);
    if (sleeper) sleeper.waits = null;
    next.says = `${name}: ${line}. “${what}” goes up to ${String(next[what])}${sleeper ? `, and ${sleeper.name} wakes up: it may try again` : ""}.`;
  };
  switch (me.line) {
    case 0:
      down(
        me.kind === "producer" ? "empty" : "full",
        me.kind === "producer"
          ? "It wakes when a consumer makes room."
          : "It wakes when there's something to take.",
      );
      break;
    case 1:
      if (!next.useMutex) {
        me.line += 1;
        next.says = `${name}: there's no mutex in this run, so it walks straight in.`;
      } else down("mutex", "Only one may touch the buffer at a time.");
      break;
    case 2: {
      const others = next.threads.filter((thread) => thread !== me && insideSync(thread));
      if (me.kind === "producer") {
        me.made += 1;
        const item = `${name}.${String(me.made)}`;
        // Without the mutex both producers may have read the same place: the second one writes over it.
        const clash = others.find((thread) => thread.kind === "producer" && thread.line === 3);
        const place = clash ? (next.in - 1 + next.size) % next.size : next.in;
        const old = clash ? next.buffer[place] : null;
        next.buffer[place] = item;
        if (!clash) next.in = (next.in + 1) % next.size;
        if (old) {
          next.lost.push(old);
          next.tone = "bad";
          next.says = `${name}: ${line}. ${clash?.name ?? ""} is inside too and hasn't left yet. Both used the same place, so ${old} is lost: a race condition.`;
        } else next.says = `${name}: ${line}. ${item} lies in place ${String(place + 1)}.`;
      } else {
        const item = next.buffer[next.out] ?? null;
        next.buffer[next.out] = null;
        if (item) next.taken.push(item);
        else next.tone = "bad";
        next.says = item
          ? `${name}: ${line}. It takes ${item} out of place ${String(next.out + 1)}.`
          : `${name}: ${line}. The place is empty: “full” counted an item that was lost. The program goes on with rubbish.`;
        next.out = (next.out + 1) % next.size;
      }
      me.line += 1;
      break;
    }
    case 3:
      if (next.useMutex) up("mutex");
      else next.says = `${name} leaves the buffer.`;
      me.line += 1;
      break;
    default:
      up(me.kind === "producer" ? "full" : "empty");
      me.line = 0;
  }
  return next;
}
