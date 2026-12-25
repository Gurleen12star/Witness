import { modeText, runShell, startShell, type ShellSetup, type ShellState } from "@witness/shared";
import { changesOf, copyShell, HOME, stagesOf, type ShellStage } from "@witness/shared/linuxlab";
import { useState } from "react";
import { Console, type Said } from "./Console";
import { Guide } from "./Guide";
import { LINUX_LABS, type LinuxWorld } from "./linux/linux-labs";
import { labProgress } from "./progress";
import { useWalk } from "./use-walk";
import { Walk } from "./Walk";

const FREE = "free";
const progress = labProgress("witness-linuxlab");
const FREE_SETUP: ShellSetup = {
  files: {
    ...LINUX_LABS.find((lab) => lab.id === "pipes")?.setup.files,
    "notes/todo.txt": "Read about signals\nTry a pipe\n",
    "projects/hello.sh": '#!/bin/bash\necho "Hello, $1"\n',
  },
  processes: LINUX_LABS.find((lab) => lab.id === "processes")?.setup.processes ?? [],
};
const place = (state: ShellState) =>
  state.cwd === HOME
    ? "~"
    : state.cwd.startsWith(`${HOME}/`)
      ? `~${state.cwd.slice(HOME.length)}`
      : state.cwd;

/** A Linux machine in the page: guided labs, or a terminal of your own. */
export function LinuxStudio() {
  const [id, setId] = useState(() => progress.last() ?? LINUX_LABS[0]?.id ?? FREE);
  const [attempt, setAttempt] = useState(0);
  const [done, setDone] = useState(progress.done);
  const at = LINUX_LABS.findIndex((lab) => lab.id === id);
  const open = (next: string) => {
    setId(next);
    progress.open(next);
    setAttempt((n) => n + 1);
  };
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <label className="flex min-w-0 flex-1 basis-72 items-center gap-2 text-[0.9375rem] font-medium">
          <span className="shrink-0">Lab</span>
          <select
            value={at < 0 ? FREE : id}
            onChange={(event) => open(event.currentTarget.value)}
            className="h-11 w-full max-w-md min-w-0 rounded-lg border border-line-strong bg-canvas px-3"
          >
            {LINUX_LABS.map((lab, i) => (
              <option key={lab.id} value={lab.id}>
                {done.has(lab.id) ? "✓ " : ""}
                {i + 1}. {lab.title}
              </option>
            ))}
            <option value={FREE}>A free terminal</option>
          </select>
        </label>
        <p className="text-[0.875rem] text-muted">
          {LINUX_LABS.filter((lab) => done.has(lab.id)).length} of {LINUX_LABS.length} labs finished
        </p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="ml-auto h-10 rounded-lg border border-line-strong px-4 text-[0.875rem] font-medium hover:border-ink"
        >
          New machine
        </button>
      </div>
      <Machine
        key={`${id}-${String(attempt)}`}
        at={at}
        onFinished={(lab) => setDone(progress.finish(lab))}
        onNext={LINUX_LABS[at + 1] ? () => open(LINUX_LABS[at + 1]?.id ?? FREE) : undefined}
      />
    </div>
  );
}

type Shown = { id: number; stages: ShellStage[]; changed: string[]; status: number };

function Machine({
  at,
  onFinished,
  onNext,
}: {
  at: number;
  onFinished: (id: string) => void;
  onNext: (() => void) | undefined;
}) {
  const lab = LINUX_LABS[at];
  const [world, setWorld] = useState<LinuxWorld>(() => ({
    state: startShell(lab?.setup ?? FREE_SETUP),
    last: null,
    log: [],
  }));
  const [reached, setReached] = useState(0);
  const [lines, setLines] = useState<Said[]>([]);
  const [shown, setShown] = useState<Shown | null>(null);

  const run = (commands: readonly string[]) => {
    let next = world;
    let step = reached;
    const said: Omit<Said, "id">[] = [];
    let last: Omit<Shown, "id"> | null = null;
    for (const line of commands) {
      if (line === "clear") {
        said.length = 0;
        setLines([]);
        continue;
      }
      const state = copyShell(next.state);
      const stages = stagesOf(next.state, line);
      const { output, status } = runShell(state, line);
      said.push({ prompt: `${place(next.state)} $`, line, output });
      last = { stages, changed: changesOf(next.state, state), status };
      next = { state, last: { line, out: output }, log: [...next.log, line] };
      while (lab && step < lab.steps.length && lab.steps[step]?.done(next)) step += 1;
    }
    setWorld(next);
    setLines((all) => {
      const from = (all.at(-1)?.id ?? 0) + 1;
      return [...all, ...said.map((row, i) => ({ id: from + i, ...row }))].slice(-120);
    });
    if (last) {
      const now = last;
      setShown((old) => ({ id: (old?.id ?? 0) + 1, ...now }));
    }
    if (step !== reached) {
      setReached(step);
      if (lab && step === lab.steps.length) onFinished(lab.id);
    }
  };

  return (
    <div
      className={`grid min-w-0 gap-4 lg:items-start xl:gap-5 ${lab ? "lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[23rem_minmax(0,1fr)]" : ""}`}
    >
      {lab && (
        <Guide
          number={at + 1}
          title={lab.title}
          aim={lab.aim}
          theory={lab.theory}
          steps={lab.steps}
          at={reached}
          viva={lab.viva}
          onDo={(step) => run(lab.steps[step]?.how ?? [])}
          onNext={onNext}
        />
      )}
      <div className="grid min-w-0 gap-4">
        <Console
          title={`student@witness: ${place(world.state)}`}
          lines={lines}
          prompt={`${place(world.state)} $`}
          onRun={(line) => run([line])}
          tall
          hint="Type a command and press Enter. Nothing here can break anything: “New machine” brings all of it back."
          chips={["ls -la", "pwd", "cat ", "help"]}
        />
        {shown && <Told key={shown.id} shown={shown} />}
        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          <Tree state={world.state} />
          <Processes state={world.state} />
        </div>
      </div>
    </div>
  );
}

const box =
  "max-h-44 min-w-0 overflow-auto rounded-lg border border-line bg-surface px-3 py-2 font-mono text-[0.78rem] leading-relaxed whitespace-pre";

/** The line that just ran, in words. A pipe is walked through, one tool after the other. */
function Told({ shown }: { shown: Shown }) {
  const steps = shown.stages.map((stage) => ({
    title: stage.command,
    code: true,
    text: `**${stage.name}** ${stage.does}.${stage.notes.length ? ` ${stage.notes.map((note) => `${note}.`).join(" ")}` : ""}`,
  }));
  const walk = useWalk(steps);
  const stage = shown.stages[walk.at];
  const single = shown.stages.length === 1;
  const changes = shown.changed.length > 0 && (
    <p className="mt-3 text-[0.875rem] text-pretty">
      <span className="font-semibold">On the machine now: </span>
      {shown.changed.slice(0, 6).join(", ")}
      {shown.changed.length > 6 ? ` and ${String(shown.changed.length - 6)} more` : ""}.
    </p>
  );
  if (!stage) return null;
  if (single)
    return (
      <section
        aria-label="What that line did"
        className="min-w-0 rounded-2xl border border-line bg-canvas p-4 sm:p-5"
      >
        <p className="font-mono text-[0.9375rem] font-semibold break-words">{stage.command}</p>
        <p className="mt-1.5 text-[0.9375rem] text-pretty">It {stage.does}.</p>
        {stage.notes.length > 0 && (
          <ul className="mt-2 grid gap-1 text-[0.875rem]">
            {stage.notes.map((note) => (
              <li key={note} className="flex gap-2">
                <span
                  aria-hidden="true"
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-signal"
                />
                {note}.
              </li>
            ))}
          </ul>
        )}
        {changes}
        {shown.status !== 0 && (
          <p className="mt-3 text-[0.875rem]">
            <span className="font-semibold">Status {shown.status}:</span> it didn&apos;t work, or
            found nothing. 0 would mean yes.
          </p>
        )}
      </section>
    );
  return (
    <Walk walk={walk} steps={steps} label="The pipe, step by step">
      <ol aria-hidden="true" className="mt-3 flex min-w-0 flex-wrap items-center gap-1.5">
        {shown.stages.map((one, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1.5">
            {i > 0 && <span className="font-mono font-bold text-muted">|</span>}
            <span
              className={`rounded-md border px-2 py-1 font-mono text-[0.78rem] ${i === walk.at ? "border-signal bg-signal-soft font-semibold" : i < walk.at ? "border-line-strong" : "border-line text-muted"}`}
            >
              {one.name}
            </span>
          </li>
        ))}
      </ol>
      <div key={walk.at} className="ai-rise mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        {stage.input !== null && (
          <figure className="min-w-0">
            <figcaption className="mb-1 text-[0.8125rem] text-muted">Comes in</figcaption>
            {/* It scrolls, so it has to be reachable without a mouse. */}
            {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
            <pre className={box} tabIndex={0}>
              {stage.input.trimEnd() || "(nothing)"}
            </pre>
          </figure>
        )}
        <figure className="min-w-0">
          <figcaption className="mb-1 text-[0.8125rem] text-muted">Goes out</figcaption>
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
          <pre className={box} tabIndex={0}>
            {stage.output.trimEnd() || "(nothing)"}
          </pre>
        </figure>
      </div>
      {walk.last && changes}
    </Walk>
  );
}

/** The home folder as a tree, with rights; the place of the shell stands out. */
function Tree({ state }: { state: ShellState }) {
  const [hidden, setHidden] = useState(false);
  type Entry = { path: string; name: string; kind: "folder" | "file" | "link"; mode: string };
  const inside = (folder: string): Entry[] => {
    const start = `${folder}/`;
    const direct = (path: string) =>
      path.startsWith(start) && !path.slice(start.length).includes("/");
    const name = (path: string) => path.slice(start.length);
    return [
      ...[...state.folders]
        .filter(([path]) => direct(path))
        .map(([path, mode]): Entry => ({
          path,
          name: name(path),
          kind: "folder",
          mode: `d${modeText(mode)}`,
        })),
      ...[...state.files]
        .filter(([path]) => direct(path))
        .map(([path, file]): Entry => ({
          path,
          name: name(path),
          kind: "file",
          mode: `-${modeText(file.mode)}`,
        })),
      ...[...state.links]
        .filter(([path]) => direct(path))
        .map(([path, target]): Entry => ({
          path,
          name: `${name(path)} → ${target}`,
          kind: "link",
          mode: "l",
        })),
    ]
      .filter((entry) => hidden || !entry.name.startsWith("."))
      .sort((a, b) => a.name.localeCompare(b.name));
  };
  const rows = (folder: string, deep: number) =>
    deep > 6
      ? null
      : inside(folder).map((entry) => (
          <li key={entry.path} className="min-w-0">
            <span
              className={`flex min-w-0 items-center gap-2 rounded-md px-1.5 py-0.5 ${entry.path === state.cwd ? "bg-signal-soft font-semibold" : ""}`}
            >
              <Icon kind={entry.kind} />
              <span className="min-w-0 flex-1 truncate">{entry.name}</span>
              {entry.path === state.cwd && (
                <span className="shrink-0 font-sans text-[0.75rem]">you are here</span>
              )}
              <span className="shrink-0 text-[0.72rem] text-muted">{entry.mode}</span>
            </span>
            {entry.kind === "folder" && (
              <ul className="ml-3 border-l border-line pl-2">{rows(entry.path, deep + 1)}</ul>
            )}
          </li>
        ));
  const away = !state.cwd.startsWith(HOME);
  return (
    <section
      aria-label="The files"
      className="min-w-0 rounded-2xl border border-line bg-canvas p-4 sm:p-5"
    >
      <div className="flex min-w-0 items-center justify-between gap-3">
        <h3 className="text-[1rem] font-semibold">The files</h3>
        <button
          type="button"
          aria-pressed={hidden}
          onClick={() => setHidden(!hidden)}
          className="text-[0.8125rem] font-medium underline underline-offset-4"
        >
          {hidden ? "Hide the hidden ones" : "Show hidden ones"}
        </button>
      </div>
      <div className="mt-2.5 min-w-0 font-mono text-[0.8125rem]">
        <p
          className={`flex items-center gap-2 rounded-md px-1.5 py-0.5 ${state.cwd === HOME ? "bg-signal-soft font-semibold" : ""}`}
        >
          <Icon kind="folder" />
          <span className="min-w-0 flex-1 truncate">~ (/home/student)</span>
          {state.cwd === HOME && <span className="font-sans text-[0.75rem]">you are here</span>}
        </p>
        <ul className="ml-3 border-l border-line pl-2">{rows(HOME, 0)}</ul>
        {away && (
          <p className="mt-2 rounded-md bg-signal-soft px-2 py-1">You&apos;re in {state.cwd}</p>
        )}
      </div>
    </section>
  );
}

function Icon({ kind }: { kind: "folder" | "file" | "link" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`size-4 shrink-0 ${kind === "folder" ? "text-signal" : "text-muted"}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <path
        d={
          kind === "folder"
            ? "M1.500 4v8.500h13V5.500H8L6.500 3.500h-5z"
            : kind === "file"
              ? "M3.500 1.500h6l3 3v10h-9zM9.500 1.500v3h3"
              : "M6 10l4-4M5 7L3.500 8.500a2.500 2.500 0 0 0 4 4L9 11M7 5l1.500-1.500a2.500 2.500 0 0 1 4 4L11 9"
        }
      />
    </svg>
  );
}

function Processes({ state }: { state: ShellState }) {
  return (
    <section
      aria-label="The processes"
      className="min-w-0 rounded-2xl border border-line bg-canvas p-4 sm:p-5"
    >
      <h3 className="text-[1rem] font-semibold">The processes</h3>
      <ul className="mt-3 grid gap-2.5">
        {state.processes.map((process) => (
          <li key={process.pid} className="min-w-0 text-[0.8125rem]">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="shrink-0 font-mono font-semibold tabular-nums">{process.pid}</span>
              <span className="min-w-0 flex-1 truncate font-mono">{process.command}</span>
              <span className="shrink-0 text-muted">{process.user}</span>
              <span className="w-12 shrink-0 text-right font-mono tabular-nums">
                {process.cpu}%
              </span>
            </span>
            <span
              aria-hidden="true"
              className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line"
            >
              <span
                className={`block h-full rounded-full ${process.cpu > 80 ? "bg-signal" : "bg-ink/50"}`}
                style={{ width: `${String(Math.max(1, process.cpu))}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[0.75rem] text-muted">
        Number, program, whose it is, share of the CPU.
      </p>
    </section>
  );
}
