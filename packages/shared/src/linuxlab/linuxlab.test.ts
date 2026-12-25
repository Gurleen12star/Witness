import { describe, expect, it } from "vitest";
import { runShell, startShell } from "../engines/shell.js";
import {
  startSync,
  stepSync,
  changesOf,
  copyShell,
  explainCommand,
  MANUAL,
  runBanker,
  runCpu,
  runDisk,
  runPages,
  splitPipes,
  stagesOf,
} from "./index.js";

describe("the terminal, explained", () => {
  it("cuts a line at its pipes only", () => {
    expect(splitPipes(`grep "a|b" x | sort || echo $(ls | wc -l) | wc`)).toEqual([
      `grep "a|b" x`,
      "sort || echo $(ls | wc -l)",
      "wc",
    ]);
  });
  it("shows what flows between the stages and leaves the machine alone", () => {
    const state = startShell({ files: { "log.txt": "ok\nerror a\nok\nerror b\n" } });
    const stages = stagesOf(state, "cat log.txt | grep -c error > n.txt");
    expect(stages.map((stage) => stage.name)).toEqual(["cat", "grep"]);
    expect(stages[1]?.input).toBe("ok\nerror a\nok\nerror b\n");
    expect(stages[1]?.notes).toEqual(["-c: counts them", expect.stringMatching(/^>: writes/)]);
    expect(stages[1]?.changed).toEqual(["new file n.txt"]);
    expect(state.files.has("/home/student/n.txt")).toBe(false);
  });
  it("explains every command of the machine", () => {
    const machine = startShell();
    for (const name of runShell(machine, "help")
      .output.split(/[\s,]+/)
      .filter((word) => /^[a-z]+$/.test(word)))
      if (name in MANUAL) expect(explainCommand(name).does).not.toBe("runs a program");
    expect(explainCommand("COUNT=3").does).toBe("sets the variable COUNT");
    expect(explainCommand("ls -la").notes).toHaveLength(2);
  });
  it("names what a command changed", () => {
    const before = startShell({
      files: { "a.sh": "echo hi" },
      processes: [{ pid: 9, user: "student", cpu: 0, mem: 0, command: "x" }],
    });
    const after = copyShell(before);
    runShell(after, "chmod 755 a.sh; mkdir b; kill 9; cd b");
    expect(changesOf(before, after)).toEqual([
      "a.sh has other rights",
      "new folder b",
      "process 9 has ended",
      "you're in b",
    ]);
  });
});

const JOBS = [
  { name: "P1", arrival: 0, burst: 8, priority: 3 },
  { name: "P2", arrival: 1, burst: 4, priority: 1 },
  { name: "P3", arrival: 2, burst: 9, priority: 4 },
  { name: "P4", arrival: 3, burst: 5, priority: 2 },
];
describe("operating system algorithms", () => {
  it("schedules by every rule", () => {
    const order = (run: ReturnType<typeof runCpu>) =>
      run.gantt.map((bar) => `${bar.name ?? "-"}${String(bar.to)}`).join(" ");
    expect(order(runCpu(JOBS, "fcfs"))).toBe("P18 P212 P321 P426");
    expect(order(runCpu(JOBS, "sjf"))).toBe("P18 P212 P417 P326");
    expect(order(runCpu(JOBS, "srtf"))).toBe("P11 P25 P410 P117 P326");
    expect(runCpu(JOBS, "srtf").average.waiting).toBe(6.5);
    expect(order(runCpu(JOBS, "priority"))).toBe("P18 P212 P417 P326");
    const rr = runCpu(
      [
        { name: "A", arrival: 0, burst: 5, priority: 1 },
        { name: "B", arrival: 1, burst: 3, priority: 1 },
      ],
      "rr",
      2,
    );
    expect(order(rr)).toBe("A2 B4 A6 B7 A8");
    expect(rr.switches).toBe(4);
    const idle = runCpu([{ name: "A", arrival: 3, burst: 1, priority: 1 }], "fcfs");
    expect(idle.gantt[0]).toEqual({ name: null, from: 0, to: 3 });
  });
  it("replaces pages, with Belady's anomaly for FIFO", () => {
    const pages = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
    expect(runPages(pages, 3, "fifo").faults).toBe(9);
    expect(runPages(pages, 4, "fifo").faults).toBe(10);
    expect(runPages(pages, 3, "lru").faults).toBe(10);
    expect(runPages(pages, 4, "lru").faults).toBe(8);
    expect(runPages(pages, 3, "optimal").faults).toBe(7);
    expect(runPages([7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2], 3, "lfu").faults).toBe(8);
    expect(runPages(pages, 3, "clock").faults).toBeGreaterThanOrEqual(7);
  });
  it("moves the arm of a disk", () => {
    const [requests, head] = [[90, 20, 140, 60, 10, 170], 50];
    expect(runDisk(requests, head, 200, "fcfs").total).toBe(40 + 70 + 120 + 80 + 50 + 160);
    expect(runDisk(requests, head, 200, "look").total).toBe(120 + 160);
    expect(runDisk(requests, head, 200, "scan").total).toBe(149 + 189);
    expect(runDisk(requests, head, 200, "cscan").total).toBe(149 + 199 + 20);
    expect(runDisk(requests, head, 200, "clook").total).toBe(120 + 160 + 10);
    expect(runDisk(requests, head, 200, "sstf").steps.map((step) => step.to)).toEqual([
      60, 90, 140, 170, 20, 10,
    ]);
  });
  it("finds a safe order, or says there's none", () => {
    const max = [
      [7, 4],
      [3, 2],
      [9, 0],
    ];
    const held = [
      [0, 1],
      [2, 0],
      [3, 0],
    ];
    const run = runBanker([3, 3], max, held);
    expect(run.need[0]).toEqual([7, 3]);
    expect(run.order).toEqual([1]);
    expect(run.safe).toBe(false);
    expect(runBanker([5, 3], max, held).order).toEqual([1, 0, 2]);
  });
  it("keeps a buffer right with semaphores, and loses items without the mutex", () => {
    let state = startSync(2);
    // Any order the scheduler likes: nothing is lost, and nobody takes from an empty buffer.
    const order = "P1 C1 P2 P2 C1 P1 P1 P2 P1 C1 P2 P1 C1 P2 C1 C1 P2 C1 P1 C1".split(" ");
    for (let i = 0; i < 200; i += 1) state = stepSync(state, order[(i * 7) % order.length] ?? "P1");
    expect(state.lost).toEqual([]);
    expect(state.taken.length).toBeGreaterThan(5);
    expect(state.tone).not.toBe("bad");
    let bare = startSync(3, false);
    for (const name of ["P1", "P2", "P1", "P2", "P1", "P2"]) bare = stepSync(bare, name);
    expect(bare.lost).toEqual(["P1.1"]);
    let sleepy = startSync(1);
    sleepy = stepSync(sleepy, "C1");
    expect(sleepy.threads[2]?.waits).toBe("full");
  });
});
