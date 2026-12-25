import {
  CPU_RULES,
  DISK_RULES,
  PAGE_RULES,
  runBanker,
  runCpu,
  runDisk,
  runPages,
  insideSync,
  startSync,
  stepSync,
  SYNC_LINES,
  type CpuRule,
  type CpuRun,
  type CpuStep,
  type DiskRule,
  type Job,
  type PageRule,
  type SyncState,
} from "@witness/shared/linuxlab";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useWalk } from "./use-walk";
import { Walk } from "./Walk";

const TOPICS = [
  { id: "cpu", title: "CPU scheduling", line: "Who runs next?" },
  { id: "pages", title: "Page replacement", line: "Which page has to go?" },
  { id: "sync", title: "Semaphores", line: "Who may go in?" },
  { id: "banker", title: "Deadlock", line: "Can everybody finish?" },
  { id: "disk", title: "Disk scheduling", line: "Where does the arm go?" },
] as const;
type Topic = (typeof TOPICS)[number]["id"];

/** The algorithms of an operating systems course, with the student's own numbers. */
export function OsStudio() {
  const [topic, setTopic] = useState<Topic>("cpu");
  const tabs = useRef<HTMLDivElement>(null);
  const id = useId();
  const onKey = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const at = (TOPICS.findIndex((one) => one.id === topic) + by + TOPICS.length) % TOPICS.length;
    setTopic(TOPICS[at]?.id ?? "cpu");
    tabs.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[at]?.focus();
  };
  return (
    <div className="grid min-w-0 gap-4">
      <div
        ref={tabs}
        role="tablist"
        aria-label="Topic"
        className="grid min-w-0 grid-cols-2 gap-2 max-lg:[&>:last-child]:col-span-2 lg:grid-cols-5"
      >
        {TOPICS.map((one) => (
          <button
            key={one.id}
            type="button"
            role="tab"
            id={`${id}-${one.id}`}
            aria-selected={topic === one.id}
            aria-controls={`${id}-panel`}
            tabIndex={topic === one.id ? 0 : -1}
            onClick={() => setTopic(one.id)}
            onKeyDown={onKey}
            className="min-w-0 rounded-xl border border-line px-4 py-3 text-left transition-colors hover:border-ink aria-selected:border-signal aria-selected:bg-signal-soft"
          >
            <span className="block text-[0.9375rem] font-semibold">{one.title}</span>
            <span className="block text-[0.8125rem] text-muted">{one.line}</span>
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-${topic}`}
        className="grid min-w-0 gap-4"
      >
        {topic === "cpu" ? (
          <Cpu />
        ) : topic === "pages" ? (
          <Pages />
        ) : topic === "sync" ? (
          <Sync />
        ) : topic === "banker" ? (
          <Banker />
        ) : (
          <Disk />
        )}
      </div>
    </div>
  );
}

const cell =
  "h-9 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-2 text-center font-mono text-[0.875rem] tabular-nums outline-none focus:border-ink";
const card = "min-w-0 rounded-2xl border border-line bg-canvas p-4 sm:p-5";
const small =
  "inline-flex h-9 items-center rounded-lg border border-line-strong bg-canvas px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink disabled:opacity-50";
const TONES = ["#c2410c", "#2563eb", "#0f766e", "#7c3aed", "#b45309", "#be185d"];
const toneOf = (at: number) => TONES[at % TONES.length] ?? "#c2410c";

/** Something wider than a phone: it scrolls sideways, with the arrow keys too. */
function Wide({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      // It scrolls, so it has to be reachable without a mouse.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className="relative mt-3 overflow-x-auto pb-1"
    >
      {children}
    </div>
  );
}

/** Two columns: what the student sets, and what happens. */
function Split({ set, children }: { set: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[21rem_minmax(0,1fr)] lg:items-start xl:gap-5">
      <div className={card}>{set}</div>
      <div className="grid min-w-0 gap-4">{children}</div>
    </div>
  );
}
function Rule<T extends string>({
  value,
  rules,
  onChange,
}: {
  value: T;
  rules: Record<T, { name: string; idea: string }>;
  onChange: (rule: T) => void;
}) {
  return (
    <>
      <label className="grid min-w-0 gap-1 text-[0.8125rem] font-medium">
        Rule
        <select
          value={value}
          onChange={(event) => onChange(event.currentTarget.value as T)}
          className="h-10 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-2.5 text-[0.9375rem]"
        >
          {(Object.keys(rules) as T[]).map((rule) => (
            <option key={rule} value={rule}>
              {rules[rule].name}
            </option>
          ))}
        </select>
      </label>
      <p className="mt-2 text-[0.875rem] text-pretty text-muted">{rules[value].idea}</p>
    </>
  );
}
function NumberCell({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <input
      type="number"
      aria-label={label}
      className={cell}
      value={value}
      min={min}
      max={max}
      onChange={(event) => {
        const next = Math.round(event.currentTarget.valueAsNumber);
        if (Number.isFinite(next)) onChange(Math.max(min, Math.min(max, next)));
      }}
    />
  );
}
/** Numbers typed with spaces or commas; what can't be read is left out. */
const numbers = (text: string, max: number, most: number) =>
  (text.match(/\d+/g) ?? [])
    .map(Number)
    .filter((n) => n <= max)
    .slice(0, most);

/* --------------------------------------------------------------------------------- CPU */
const JOBS: Job[] = [
  { name: "P1", arrival: 0, burst: 7, priority: 3 },
  { name: "P2", arrival: 2, burst: 4, priority: 1 },
  { name: "P3", arrival: 4, burst: 1, priority: 4 },
  { name: "P4", arrival: 5, burst: 4, priority: 2 },
];

function Cpu() {
  const [jobs, setJobs] = useState(JOBS);
  const [rule, setRule] = useState<CpuRule>("fcfs");
  const [quantum, setQuantum] = useState(2);
  const run = runCpu(jobs, rule, quantum);
  const change = (at: number, next: Partial<Job>) =>
    setJobs(jobs.map((job, i) => (i === at ? { ...job, ...next } : job)));
  return (
    <Split
      set={
        <>
          <Rule value={rule} rules={CPU_RULES} onChange={setRule} />
          {rule === "rr" && (
            <div className="mt-3 flex items-center gap-3 text-[0.875rem] font-medium">
              Quantum
              <span className="w-20">
                <NumberCell
                  label="Quantum"
                  value={quantum}
                  min={1}
                  max={20}
                  onChange={setQuantum}
                />
              </span>
            </div>
          )}
          <table className="mt-4 w-full table-fixed text-[0.8125rem]">
            <thead>
              <tr className="text-muted">
                {["Job", "Arrives", "Burst", "Priority"].map((head) => (
                  <th key={head} scope="col" className="px-1 pb-1.5 font-medium">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jobs.map((job, i) => (
                <tr key={job.name}>
                  <th scope="row" className="px-1 py-1 font-semibold" style={{ color: "inherit" }}>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="size-3 rounded-[3px]"
                        style={{ background: toneOf(i) }}
                      />
                      {job.name}
                    </span>
                  </th>
                  <td className="px-1 py-1">
                    <NumberCell
                      label={`${job.name} arrives at`}
                      value={job.arrival}
                      min={0}
                      max={99}
                      onChange={(arrival) => change(i, { arrival })}
                    />
                  </td>
                  <td className="px-1 py-1">
                    <NumberCell
                      label={`${job.name} burst`}
                      value={job.burst}
                      min={1}
                      max={50}
                      onChange={(burst) => change(i, { burst })}
                    />
                  </td>
                  <td className="px-1 py-1">
                    <NumberCell
                      label={`${job.name} priority`}
                      value={job.priority}
                      min={0}
                      max={99}
                      onChange={(priority) => change(i, { priority })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={small}
              disabled={jobs.length >= 6}
              onClick={() =>
                setJobs([
                  ...jobs,
                  { name: `P${String(jobs.length + 1)}`, arrival: 0, burst: 3, priority: 1 },
                ])
              }
            >
              One more job
            </button>
            <button
              type="button"
              className={small}
              disabled={jobs.length <= 1}
              onClick={() => setJobs(jobs.slice(0, -1))}
            >
              One less
            </button>
          </div>
        </>
      }
    >
      <CpuWalk key={JSON.stringify([jobs, rule, quantum])} run={run} jobs={jobs} />
      <Compare jobs={jobs} quantum={quantum} rule={rule} onRule={setRule} />
    </Split>
  );
}

const two = (value: number) => String(Math.round(value * 100) / 100);

function CpuWalk({ run, jobs }: { run: CpuRun; jobs: readonly Job[] }) {
  const walk = useWalk(run.steps);
  const step: CpuStep | undefined = run.steps[walk.at];
  const total = run.gantt.at(-1)?.to ?? 1;
  const now = step?.until ?? 0;
  const at = (name: string | null) => jobs.findIndex((job) => job.name === name);
  return (
    <>
      <figure className={card}>
        <figcaption className="flex flex-wrap items-baseline justify-between gap-2 text-[0.875rem]">
          <span className="font-semibold">Gantt chart</span>
          <span className="text-muted">
            Time {step?.time ?? 0} to {now}
          </span>
        </figcaption>
        <Wide label="Gantt chart">
          <div style={{ minWidth: `${String(Math.max(300, total * 14))}px` }}>
            <div className="flex h-14 overflow-hidden rounded-lg border border-line-strong">
              {run.steps.map((one, i) => {
                const seen = i <= walk.at;
                return (
                  <span
                    key={i}
                    className={`grid min-w-0 place-content-center border-r border-canvas text-[0.8125rem] font-semibold transition-opacity duration-500 last:border-r-0 ${seen ? "" : "opacity-0"} ${i === walk.at ? "ring-2 ring-ink ring-inset" : ""} ${one.running ? "text-white" : "text-muted"}`}
                    style={{
                      width: `${String(((one.until - one.time) / total) * 100)}%`,
                      background: one.running ? toneOf(at(one.running)) : "var(--surface)",
                    }}
                  >
                    {one.running ?? "idle"}
                  </span>
                );
              })}
            </div>
            <div className="relative mt-1 h-5 font-mono text-[0.75rem] text-muted tabular-nums">
              {[0, ...new Set(run.steps.map((one) => one.until))].map((time, i, all) => (
                <span
                  key={time}
                  className={`absolute ${i === 0 ? "" : i === all.length - 1 ? "-translate-x-full" : "-translate-x-1/2"}`}
                  style={{ left: `${String((time / total) * 100)}%` }}
                >
                  {time}
                </span>
              ))}
            </div>
          </div>
        </Wide>
        <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <p className="text-[0.8125rem] text-muted">Ready queue, front first</p>
            <p className="mt-1.5 flex min-h-9 flex-wrap gap-1.5">
              {step?.queue.map((name) => (
                <span
                  key={name}
                  className="ai-rise grid h-9 min-w-11 place-content-center rounded-lg px-2 text-[0.8125rem] font-semibold text-white"
                  style={{ background: toneOf(at(name)) }}
                >
                  {name}
                </span>
              ))}
              {!step?.queue.length && <span className="self-center text-[0.875rem]">Empty</span>}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[0.8125rem] text-muted">Work left</p>
            <ul className="mt-1.5 grid gap-1.5">
              {jobs.map((job, i) => {
                const left = step?.left[job.name] ?? job.burst;
                return (
                  <li key={job.name} className="flex items-center gap-2 text-[0.8125rem]">
                    <span className="w-7 font-semibold">{job.name}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                      <span
                        className="block h-full rounded-full transition-[width] duration-500"
                        style={{
                          width: `${String((left / job.burst) * 100)}%`,
                          background: toneOf(i),
                        }}
                      />
                    </span>
                    <span className="w-6 text-right font-mono tabular-nums">{left}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </figure>
      <Walk walk={walk} steps={run.steps} label="The schedule, step by step" />
      {walk.last && (
        <div className={`${card} ai-rise`}>
          <h3 className="text-[1rem] font-semibold">Work it out on paper, then compare</h3>
          <p className="mt-1 text-[0.875rem] text-pretty text-muted">
            Turnaround is finish minus arrival. Waiting is turnaround minus burst. Response is the
            first start minus arrival.
          </p>
          <Wide label="Times of each job">
            <table className="w-full text-right font-mono text-[0.8125rem] tabular-nums">
              <thead className="font-sans text-muted">
                <tr className="border-b border-line">
                  {["Job", "Arrival", "Burst", "Finish", "Turnaround", "Waiting", "Response"].map(
                    (head) => (
                      <th
                        key={head}
                        scope="col"
                        className="px-2 py-1.5 font-medium first:text-left"
                      >
                        {head}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {run.rows.map((row) => (
                  <tr key={row.name} className="border-b border-line">
                    <th scope="row" className="px-2 py-1.5 text-left font-sans font-semibold">
                      {row.name}
                    </th>
                    {[
                      row.arrival,
                      row.burst,
                      row.finish,
                      row.turnaround,
                      row.waiting,
                      row.response,
                    ].map((value, i) => (
                      <td key={i} className="px-2 py-1.5">
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="font-semibold">
                  <th scope="row" colSpan={4} className="px-2 py-2 text-left font-sans">
                    Average
                  </th>
                  <td className="px-2">{two(run.average.turnaround)}</td>
                  <td className="px-2">{two(run.average.waiting)}</td>
                  <td className="px-2">{two(run.average.response)}</td>
                </tr>
              </tbody>
            </table>
          </Wide>
        </div>
      )}
    </>
  );
}

/** The same jobs under every rule. */
function Compare({
  jobs,
  quantum,
  rule,
  onRule,
}: {
  jobs: readonly Job[];
  quantum: number;
  rule: CpuRule;
  onRule: (rule: CpuRule) => void;
}) {
  const all = (Object.keys(CPU_RULES) as CpuRule[]).map((one) => ({
    rule: one,
    waiting: runCpu(jobs, one, quantum).average.waiting,
  }));
  const most = Math.max(...all.map((one) => one.waiting), 0.01);
  const best = Math.min(...all.map((one) => one.waiting));
  return (
    <div className={card}>
      <h3 className="text-[1rem] font-semibold">Average waiting time, rule by rule</h3>
      <ul className="mt-3 grid gap-2">
        {all.map((one) => (
          <li key={one.rule}>
            <button
              type="button"
              aria-pressed={one.rule === rule}
              onClick={() => onRule(one.rule)}
              className="grid w-full min-w-0 grid-cols-[minmax(0,11rem)_minmax(0,1fr)_3rem] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[0.8125rem] transition-colors hover:bg-surface aria-pressed:bg-surface aria-pressed:font-semibold"
            >
              <span className="min-w-0 text-pretty">{CPU_RULES[one.rule].name}</span>
              <span aria-hidden="true" className="h-3 min-w-0 rounded-r-[4px]">
                <span
                  className={`block h-full rounded-r-[4px] transition-[width] duration-500 ${one.waiting === best ? "bg-success" : "bg-ink/40"}`}
                  style={{ width: `${String(Math.max(1, (one.waiting / most) * 100))}%` }}
                />
              </span>
              <span className="text-right font-mono tabular-nums">{two(one.waiting)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[0.8125rem] text-muted">
        Green has the shortest wait for these jobs.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------------------- Pages */
function Pages() {
  const [text, setText] = useState("7 0 1 2 0 3 0 4 2 3 0 3 2");
  const [size, setSize] = useState(3);
  const [rule, setRule] = useState<PageRule>("fifo");
  const pages = numbers(text, 99, 30);
  return (
    <Split
      set={
        <div className="grid min-w-0 gap-4">
          <div>
            <Rule value={rule} rules={PAGE_RULES} onChange={setRule} />
          </div>
          <label className="grid min-w-0 gap-1 text-[0.8125rem] font-medium">
            Pages, in the order they&apos;re needed
            <input
              className={`${cell} text-left`}
              value={text}
              spellCheck={false}
              onChange={(event) => setText(event.currentTarget.value)}
            />
          </label>
          <div className="flex items-center gap-3 text-[0.875rem] font-medium">
            Frames
            <span className="w-20">
              <NumberCell label="Frames" value={size} min={1} max={7} onChange={setSize} />
            </span>
          </div>
          <button
            type="button"
            className={small}
            onClick={() => {
              setText("1 2 3 4 1 2 5 1 2 3 4 5");
              setRule("fifo");
              setSize(3);
            }}
          >
            Try Belady&apos;s anomaly
          </button>
        </div>
      }
    >
      {pages.length ? (
        <PageWalk key={JSON.stringify([pages, size, rule])} pages={pages} size={size} rule={rule} />
      ) : (
        <p className={card}>Write some page numbers, with spaces between.</p>
      )}
    </Split>
  );
}

function PageWalk({ pages, size, rule }: { pages: number[]; size: number; rule: PageRule }) {
  const run = runPages(pages, size, rule);
  const walk = useWalk(run.steps);
  const so = run.steps.slice(0, walk.at + 1);
  const faults = so.filter((step) => !step.hit).length;
  return (
    <>
      <figure className={card}>
        <figcaption className="flex flex-wrap items-baseline justify-between gap-2 text-[0.875rem]">
          <span className="font-semibold">Memory after each page</span>
          <span className="text-muted">
            {faults} faults, {so.length - faults} hits
          </span>
        </figcaption>
        <Wide label="Frames">
          <div className="flex w-max gap-1.5">
            {run.steps.map((step, i) => {
              const seen = i <= walk.at;
              return (
                <button
                  key={i}
                  type="button"
                  aria-current={i === walk.at ? "step" : undefined}
                  onClick={() => walk.go(i)}
                  className={`grid w-11 gap-1 rounded-lg p-1 text-center font-mono text-[0.875rem] tabular-nums transition-colors ${i === walk.at ? "bg-signal-soft" : "hover:bg-surface"}`}
                >
                  <span className="font-semibold">
                    <span className="sr-only">Step {i + 1}: page </span>
                    {step.page}
                  </span>
                  {step.frames.map((page, frame) => (
                    <span
                      key={frame}
                      className={`grid h-9 place-content-center rounded-md border transition-opacity duration-300 ${seen ? "" : "opacity-0"} ${frame === step.frame ? (step.hit ? "border-success bg-success/15 font-bold" : "border-signal bg-signal text-on-signal font-bold") : "border-line-strong"}`}
                    >
                      {page ?? " "}
                    </span>
                  ))}
                  <span
                    className={`font-sans text-[0.7rem] ${seen ? "" : "opacity-0"} ${step.hit ? "text-success" : ""}`}
                  >
                    {step.hit ? "hit" : "fault"}
                  </span>
                </button>
              );
            })}
          </div>
        </Wide>
      </figure>
      <Walk walk={walk} steps={run.steps} label="The pages, step by step" />
      <div className={card}>
        <h3 className="text-[1rem] font-semibold">Faults with other rules and sizes</h3>
        <Wide label="Faults by rule and size">
          <table className="w-full text-center font-mono text-[0.8125rem] tabular-nums">
            <thead className="font-sans text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="py-1.5 pr-3 text-left font-medium">
                  Frames
                </th>
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <th key={n} scope="col" className="px-2 font-medium">
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(PAGE_RULES) as PageRule[]).map((one) => (
                <tr key={one} className="border-b border-line">
                  <th scope="row" className="py-1.5 pr-3 text-left font-sans font-medium">
                    {PAGE_RULES[one].name}
                  </th>
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <td
                      key={n}
                      className={`px-2 ${n === size && one === rule ? "bg-signal-soft font-bold" : ""}`}
                    >
                      {runPages(pages, n, one).faults}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Wide>
        <p className="mt-2 text-[0.8125rem] text-pretty text-muted">
          Read a row from left to right. If a number grows although there are more frames,
          you&apos;ve found Belady&apos;s anomaly. LRU and Optimal never show it.
        </p>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- Semaphores */
function Sync() {
  const [size, setSize] = useState(3);
  const [mutex, setMutex] = useState(true);
  return (
    <Split
      set={
        <div className="grid min-w-0 gap-4">
          <p className="text-[0.875rem] text-pretty text-muted">
            Two producers fill a buffer, one consumer empties it. Three semaphores keep order:
            “empty” counts free places, “full” counts items, “mutex” lets one in at a time. Below,
            you&apos;re the scheduler: any thread may run its next line at any moment.
          </p>
          <div className="flex items-center gap-3 text-[0.875rem] font-medium">
            Places in the buffer
            <span className="w-20">
              <NumberCell label="Places" value={size} min={1} max={6} onChange={setSize} />
            </span>
          </div>
          <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-[0.9375rem] font-medium">
            <input
              type="checkbox"
              checked={mutex}
              onChange={(event) => setMutex(event.currentTarget.checked)}
              className="size-6 accent-[var(--signal)]"
            />
            Use the mutex
          </label>
          <p className="text-[0.8125rem] text-pretty text-muted">
            {mutex
              ? "Try to make two of them stand in the buffer at once. You can't."
              : "Now let P1 and P2 both go in before either writes, and watch an item vanish."}
          </p>
        </div>
      }
    >
      <SyncRun key={`${String(size)}-${String(mutex)}`} size={size} mutex={mutex} />
    </Split>
  );
}

function SyncRun({ size, mutex }: { size: number; mutex: boolean }) {
  const [past, setPast] = useState<SyncState[]>(() => [startSync(size, mutex)]);
  const state = past[past.length - 1] ?? startSync(size, mutex);
  const [auto, setAuto] = useState(false);
  const run = (name: string) => setPast((all) => [...all, stepSync(state, name)].slice(-200));
  useEffect(() => {
    if (!auto) return;
    const awake = state.threads.filter((thread) => !thread.waits);
    const timer = window.setTimeout(() => {
      const next = awake[(past.length * 7 + past.length) % Math.max(1, awake.length)];
      if (next) setPast((all) => [...all, stepSync(state, next.name)].slice(-200));
      else setAuto(false);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [auto, state, past.length]);
  return (
    <>
      <div className={card}>
        <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3">
          {(["empty", "full", "mutex"] as const).map((name) => (
            <p key={name} className="text-[0.875rem] text-muted">
              {name}
              <span className="ml-2 font-mono text-[1.375rem] font-semibold text-ink tabular-nums">
                {name === "mutex" && !mutex ? "–" : state[name]}
              </span>
            </p>
          ))}
          <p className="ml-auto text-[0.875rem] text-muted">
            Taken {state.taken.length}, lost{" "}
            <span className={state.lost.length ? "font-semibold text-signal" : ""}>
              {state.lost.length}
            </span>
          </p>
        </div>
        <ol aria-label="The buffer" className="mt-3 flex min-w-0 flex-wrap gap-2">
          {state.buffer.map((item, i) => (
            <li
              key={i}
              className={`grid h-16 min-w-16 flex-1 place-content-center rounded-xl border-2 text-center font-mono text-[0.9375rem] font-semibold transition-colors ${item ? "border-signal bg-signal-soft" : "border-dashed border-line-strong text-muted"}`}
            >
              {item ?? "free"}
              <span className="font-sans text-[0.7rem] font-normal text-muted">
                {[i === state.in ? "in" : "", i === state.out ? "out" : ""]
                  .filter(Boolean)
                  .join(", ") || `${String(i + 1)}`}
              </span>
            </li>
          ))}
        </ol>
        <p
          aria-live="polite"
          className={`mt-4 min-h-[3.25rem] rounded-xl px-4 py-3 text-[0.9375rem] text-pretty ${state.tone === "bad" ? "bg-signal-soft font-medium" : "bg-surface"}`}
        >
          {state.says}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={small}
            disabled={past.length <= 1}
            onClick={() => {
              setAuto(false);
              setPast((all) => all.slice(0, -1));
            }}
          >
            Back
          </button>
          <button
            type="button"
            className={small}
            aria-pressed={auto}
            onClick={() => setAuto(!auto)}
          >
            {auto ? "Pause" : "Let the scheduler choose"}
          </button>
          <button
            type="button"
            className={small}
            onClick={() => {
              setAuto(false);
              setPast([startSync(size, mutex)]);
            }}
          >
            Start again
          </button>
        </div>
      </div>
      <ul className="grid min-w-0 gap-4 md:grid-cols-3">
        {state.threads.map((thread) => (
          <li key={thread.name} className={`${card} ${insideSync(thread) ? "border-signal" : ""}`}>
            <p className="flex items-baseline justify-between gap-2">
              <span className="text-[1rem] font-semibold">{thread.name}</span>
              <span className="text-[0.8125rem] text-muted">
                {thread.waits ? `sleeps at ${thread.waits}` : thread.kind}
              </span>
            </p>
            <ol className="mt-2.5 grid gap-0.5 font-mono text-[0.8125rem]">
              {SYNC_LINES[thread.kind].map((line, i) => (
                <li
                  key={line}
                  aria-current={i === thread.line ? "step" : undefined}
                  className={`rounded-md px-2 py-1 ${i === thread.line ? "bg-signal-soft font-semibold" : ""} ${!mutex && line.includes("mutex") ? "text-muted line-through" : ""}`}
                >
                  {line}
                </li>
              ))}
            </ol>
            <button
              type="button"
              disabled={thread.waits !== null}
              onClick={() => {
                setAuto(false);
                run(thread.name);
              }}
              className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-lg bg-ink px-3 text-[0.8125rem] font-semibold text-canvas disabled:opacity-50"
            >
              {thread.waits ? `${thread.name} sleeps` : `Let ${thread.name} run one line`}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------------------ Banker */
const MAX = [
  [6, 4, 3],
  [3, 2, 2],
  [8, 0, 2],
  [2, 2, 2],
];
const HELD = [
  [1, 1, 0],
  [2, 0, 0],
  [3, 0, 2],
  [2, 1, 1],
];
function Banker() {
  const [free, setFree] = useState([3, 2, 1]);
  const [max, setMax] = useState(MAX);
  const [held, setHeld] = useState(HELD);
  const run = runBanker(free, max, held);
  const kinds = ["A", "B", "C"];
  const put = (table: number[][], row: number, column: number, value: number) =>
    table.map((line, i) => (i === row ? line.map((old, j) => (j === column ? value : old)) : line));
  return (
    <Split
      set={
        <div className="grid min-w-0 gap-4">
          <p className="text-[0.875rem] text-pretty text-muted">
            Four processes, three kinds of things such as printers. Everybody says at the start how
            many it may need at most. The banker asks: is there an order in which all can finish?
          </p>
          <fieldset className="min-w-0">
            <legend className="mb-1.5 text-[0.8125rem] font-medium">Free now</legend>
            <div className="grid grid-cols-3 gap-1.5">
              {free.map((value, j) => (
                <NumberCell
                  key={j}
                  label={`Free ${kinds[j] ?? ""}`}
                  value={value}
                  min={0}
                  max={20}
                  onChange={(next) => setFree(free.map((old, k) => (k === j ? next : old)))}
                />
              ))}
            </div>
          </fieldset>
          {max.map((row, i) => (
            <fieldset key={i} className="min-w-0">
              <legend className="mb-1.5 text-[0.8125rem] font-medium">
                P{i}: holds, and at most
              </legend>
              <div className="grid gap-1.5">
                <div className="grid grid-cols-[3.500rem_repeat(3,minmax(0,1fr))] items-center gap-1.5 text-[0.75rem] text-muted">
                  Holds
                  {row.map((most, j) => (
                    <NumberCell
                      key={j}
                      label={`P${String(i)} holds ${kinds[j] ?? ""}`}
                      value={held[i]?.[j] ?? 0}
                      min={0}
                      max={most}
                      onChange={(value) => setHeld(put(held, i, j, value))}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-[3.500rem_repeat(3,minmax(0,1fr))] items-center gap-1.5 text-[0.75rem] text-muted">
                  At most
                  {row.map((most, j) => (
                    <NumberCell
                      key={j}
                      label={`P${String(i)} needs at most ${kinds[j] ?? ""}`}
                      value={most}
                      min={held[i]?.[j] ?? 0}
                      max={20}
                      onChange={(value) => setMax(put(max, i, j, value))}
                    />
                  ))}
                </div>
              </div>
            </fieldset>
          ))}
        </div>
      }
    >
      <BankerWalk
        key={JSON.stringify([free, max, held])}
        run={run}
        max={max}
        held={held}
        free={free}
      />
    </Split>
  );
}

function BankerWalk({
  run,
  max,
  held,
  free,
}: {
  run: ReturnType<typeof runBanker>;
  max: number[][];
  held: number[][];
  free: number[];
}) {
  const walk = useWalk(run.steps);
  const step = run.steps[walk.at];
  const before = run.steps[walk.at - 1]?.work ?? free;
  return (
    <>
      <figure className={card}>
        <figcaption className="text-[0.875rem] font-semibold">The table</figcaption>
        <Wide label="What each process holds and needs">
          <table className="w-full text-center font-mono text-[0.875rem] whitespace-nowrap tabular-nums">
            <thead className="font-sans text-[0.8125rem] text-muted">
              <tr className="border-b border-line">
                {["", "Holds", "At most", "Still needs", ""].map((head, i) => (
                  <th key={i} scope="col" className="px-3 py-1.5 font-medium">
                    {head || <span className="sr-only">{i ? "State" : "Process"}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {max.map((row, i) => {
                const over = step?.finished[i];
                return (
                  <tr
                    key={i}
                    className={`border-b border-line transition-colors duration-500 ${step?.process === i ? "bg-signal-soft" : ""}`}
                  >
                    <th scope="row" className="px-3 py-2 font-sans font-semibold">
                      P{i}
                    </th>
                    <td className="px-3">{over ? "0 0 0" : held[i]?.join(" ")}</td>
                    <td className="px-3">{row.join(" ")}</td>
                    <td className="px-3 font-semibold">{run.need[i]?.join(" ")}</td>
                    <td className="px-3 font-sans text-[0.8125rem]">
                      {over ? <span className="text-success">finished</span> : "waits"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Wide>
        <p className="mt-3 text-[0.9375rem]">
          Free: <span className="font-mono">{before.join(" ")}</span>
          {step?.process !== null && (
            <>
              {" "}
              → <span className="font-mono font-semibold">{step?.work.join(" ")}</span>
            </>
          )}
        </p>
      </figure>
      <Walk walk={walk} steps={run.steps} label="The banker, step by step" />
    </>
  );
}

/* -------------------------------------------------------------------------------- Disk */
function Disk() {
  const [text, setText] = useState("82 170 43 140 24 16 190");
  const [head, setHead] = useState(50);
  const [rule, setRule] = useState<DiskRule>("fcfs");
  const requests = numbers(text, 199, 14);
  return (
    <Split
      set={
        <div className="grid min-w-0 gap-4">
          <div>
            <Rule value={rule} rules={DISK_RULES} onChange={setRule} />
          </div>
          <label className="grid min-w-0 gap-1 text-[0.8125rem] font-medium">
            Tracks asked for, 0 to 199
            <input
              className={`${cell} text-left`}
              value={text}
              spellCheck={false}
              onChange={(event) => setText(event.currentTarget.value)}
            />
          </label>
          <div className="flex items-center gap-3 text-[0.875rem] font-medium">
            The arm stands at
            <span className="w-20">
              <NumberCell label="Start track" value={head} min={0} max={199} onChange={setHead} />
            </span>
          </div>
          <p className="text-[0.8125rem] text-pretty text-muted">
            The disk has 200 tracks, and the arm moves towards higher numbers first.
          </p>
        </div>
      }
    >
      {requests.length ? (
        <DiskWalk
          key={JSON.stringify([requests, head, rule])}
          requests={requests}
          head={head}
          rule={rule}
          onRule={setRule}
        />
      ) : (
        <p className={card}>Write some track numbers, with spaces between.</p>
      )}
    </Split>
  );
}

function DiskWalk({
  requests,
  head,
  rule,
  onRule,
}: {
  requests: number[];
  head: number;
  rule: DiskRule;
  onRule: (rule: DiskRule) => void;
}) {
  const run = runDisk(requests, head, 200, rule);
  const walk = useWalk(run.steps);
  const [wide, row] = [640, 30];
  const x = (track: number) => 20 + (track / 199) * (wide - 40);
  const high = 44 + run.steps.length * row;
  const totals = (Object.keys(DISK_RULES) as DiskRule[]).map((one) => ({
    rule: one,
    total: runDisk(requests, head, 200, one).total,
  }));
  return (
    <>
      <figure className={card}>
        <figcaption className="flex flex-wrap items-baseline justify-between gap-2 text-[0.875rem]">
          <span className="font-semibold">The way of the arm</span>
          <span className="text-muted">{run.steps[walk.at]?.total ?? 0} tracks so far</span>
        </figcaption>
        <svg
          viewBox={`0 0 ${String(wide)} ${String(high)}`}
          role="img"
          aria-label={`The arm goes from ${String(head)} to ${run.steps
            .slice(0, walk.at + 1)
            .map((step) => String(step.to))
            .join(", ")}`}
          className="mt-3 block h-auto w-full"
        >
          <line
            x1={x(0)}
            x2={x(199)}
            y1="24"
            y2="24"
            className="stroke-line-strong"
            strokeWidth="2"
          />
          {[...new Set([0, 199, head, ...requests])].map((track) => (
            <g key={track}>
              <line x1={x(track)} x2={x(track)} y1="19" y2={high - 8} className="stroke-line" />
              <text
                x={x(track)}
                y="13"
                textAnchor="middle"
                className={`font-mono text-[11px] max-sm:text-[15px] ${track === head ? "fill-signal font-bold" : "fill-muted"}`}
              >
                {track}
              </text>
            </g>
          ))}
          {run.steps.slice(0, walk.at + 1).map((step, i) => (
            <line
              key={i}
              x1={x(step.from)}
              y1={24 + i * row}
              x2={x(step.to)}
              y2={24 + (i + 1) * row}
              strokeWidth={i === walk.at ? 4 : 2.5}
              strokeLinecap="round"
              strokeDasharray={step.served ? undefined : "5 6"}
              pathLength={step.served ? 1 : undefined}
              className={`${i === walk.at ? "stroke-signal" : "stroke-ink/60"} ${i === walk.at && step.served ? "os-draw" : ""}`}
            />
          ))}
          {[{ to: head, served: true }, ...run.steps].slice(0, walk.at + 2).map((step, i) => (
            <circle
              key={i}
              cx={x(step.to)}
              cy={24 + i * row}
              r={i === walk.at + 1 ? 6 : 4.5}
              strokeWidth="2"
              className={
                i === walk.at + 1
                  ? "fill-signal stroke-canvas"
                  : step.served
                    ? "fill-ink stroke-canvas"
                    : "fill-canvas stroke-ink"
              }
            />
          ))}
        </svg>
      </figure>
      <Walk walk={walk} steps={run.steps} label="The disk, step by step" />
      <div className={card}>
        <h3 className="text-[1rem] font-semibold">Tracks travelled, rule by rule</h3>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {totals.map((one) => (
            <li key={one.rule}>
              <button
                type="button"
                aria-pressed={one.rule === rule}
                onClick={() => onRule(one.rule)}
                className="w-full rounded-lg border border-line px-3 py-2 text-left transition-colors hover:border-ink aria-pressed:border-signal aria-pressed:bg-signal-soft"
              >
                <span className="block text-[0.8125rem] text-pretty">
                  {DISK_RULES[one.rule].name.split(",")[0]}
                </span>
                <span className="font-mono text-[1.125rem] font-semibold tabular-nums">
                  {one.total}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
