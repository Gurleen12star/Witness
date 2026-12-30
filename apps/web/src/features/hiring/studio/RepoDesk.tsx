import { loadRoom } from "@witness/content/rooms";
import { loadSim, type PublicSim } from "@witness/content/sims";
import { type AiFluency, aiFluency, workQuestion, type SimRound, type Task } from "@witness/shared";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { useRunner } from "@/features/sim/runner";
import { newSession, useSession, type Session } from "@/features/sim/session";
import { useWebRunner } from "@/features/sim/web-runner";
import { Workbench } from "@/features/sim/Workbench";
import { warmPython } from "@/features/python/runtime";
import { RichText } from "@/features/workspace/blocks/RichText";
import type { LearnSource } from "@/features/workspace/source";
import type { Solved } from "./use-interview";

export type RepoDeskControls = {
  /** Runs every test, hidden ones on the server, and says how the work was done. */
  submit: () => Promise<(Solved & { ai: AiFluency | null }) | null>;
};
type Props = {
  source: LearnSource;
  repo: string;
  /** Hints and a checked design, as in practice. */
  help: boolean;
  /** Asks something about the work. False when it isn't a good moment. */
  onAsk: (text: string) => boolean;
  controls: Ref<RepoDeskControls>;
};

/** Seconds between two questions about the work, and how many there are at most. */
const PAUSE = 75;
const MOST = 4;

function useRoom(repo: string) {
  const [room, setRoom] = useState<PublicSim | "failed" | null>(null);
  useEffect(() => {
    let live = true;
    (repo.startsWith("sim-") ? loadSim(repo) : loadRoom(repo)).then(
      (found) => live && setRoom(found ?? "failed"),
      () => live && setRoom("failed"),
    );
    return () => {
      live = false;
    };
  }, [repo]);
  return room;
}

/** The ticket of a repository: what's wanted, and what must hold. */
export function RepoTicket({ repo, onOpen }: { repo: string; onOpen: () => void }) {
  const room = useRoom(repo);
  if (!room || room === "failed") return null;
  const { round } = room;
  const { question } = round;
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="text-[1.25rem] font-semibold">{round.title}</h2>
      <p className="text-[0.875rem] text-muted">A ticket at {round.company}</p>
      {question.story.map((text, i) => (
        <p key={i} className="mt-3 text-[0.9375rem] leading-relaxed text-pretty">
          <RichText text={text} />
        </p>
      ))}
      {(
        [
          ["What it's for", question.goals],
          ["What must hold", question.must],
        ] as const
      ).map(([title, list]) => (
        <div key={title} className="mt-4">
          <h3 className="text-[0.9375rem] font-semibold">{title}</h3>
          <ul className="mt-1.5 grid list-disc gap-1.5 pl-5 text-[0.9375rem] marker:text-signal">
            {list.map((text, i) => (
              <li key={i} className="text-pretty">
                <RichText text={text} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      <button
        type="button"
        onClick={onOpen}
        className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-ink px-5 text-[0.9375rem] font-semibold text-canvas"
      >
        Open the repository
      </button>
    </div>
  );
}

/** A real repository in the interview: the files, the assistant, the tests. */
export function RepoDesk(props: Props) {
  const room = useRoom(props.repo);
  if (room === "failed")
    return (
      <p className="p-5 text-muted">
        The repository didn&apos;t open. Tell Witty how you&apos;d approach a change in a codebase
        you don&apos;t know, and go on.
      </p>
    );
  if (!room?.task) return <p className="p-5 text-muted">Opening the repository…</p>;
  return <Desk {...props} round={room.round} task={room.task} />;
}

function Desk({
  source,
  round,
  task,
  help,
  onAsk,
  controls,
}: Props & { round: SimRound; task: Task }) {
  const [initial] = useState(() => ({
    ...newSession(
      `interview-${round.id}`,
      help ? "practice" : "timed",
      task.starter,
      round.minutes,
    ),
    screen: "code" as const,
  }));
  const [session, update] = useSession(initial);
  const web = Boolean(round.stack && round.stack !== "python");
  const python = useRunner({ round, task, source, session, update });
  const javascript = useWebRunner({ round, task, session, update });
  const runner = web ? javascript : python;
  useEffect(() => {
    if (!web) warmPython();
  }, [web]);

  // Witty watches the work, and asks about what it sees.
  const latest = useRef(session);
  useEffect(() => {
    latest.current = session;
  }, [session]);
  const ask = useRef(onAsk);
  useEffect(() => {
    ask.current = onAsk;
  }, [onAsk]);
  useEffect(() => {
    const asked = new Set<string>();
    let last = Date.now() - (PAUSE - 45) * 1000;
    const timer = window.setInterval(() => {
      if (asked.size >= MOST || Date.now() - last < PAUSE * 1000) return;
      const next = workQuestion(seenOf(latest.current, task), asked);
      if (next && ask.current(next.text)) {
        asked.add(next.id);
        last = Date.now();
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [task]);

  useImperativeHandle(controls, () => ({
    submit: async () => {
      const now = latest.current;
      const run = await runner.handIn(now.files, now.cases);
      const outcome = await source.submit(
        round.id,
        {
          files: now.files,
          flowchart: null,
          seconds: Math.round((Date.now() - now.startedAt) / 1000),
        },
        run.visible,
      );
      const code = round.write.map((path) => `# ${path}\n${now.files[path] ?? ""}`).join("\n\n");
      return {
        passed: outcome.results.filter((result) => result.passed).length,
        total: outcome.results.length,
        code,
        probes: round.defend
          .slice(0, 2)
          .map(({ question: text, points, model }) => ({ text, points, model })),
        ai: aiFluency(now),
      };
    },
  }));

  return (
    <div className="flex min-h-[36rem] min-w-0 flex-1 flex-col overflow-hidden p-1.5 lg:min-h-0">
      <Workbench
        round={round}
        task={task}
        given={task.starter}
        session={session}
        update={update}
        source={source}
        runner={runner}
        onTests={() => undefined}
      />
    </div>
  );
}

function seenOf(session: Session, task: Task) {
  const now = Date.now();
  const seconds = Math.round((now - session.startedAt) / 1000);
  const last = session.events.at(-1)?.at ?? 0;
  return {
    seconds,
    quiet: seconds - last,
    edited: Object.entries(session.files).some(([path, text]) => task.starter[path] !== text),
    planned: session.plannedFirst,
    prompts: session.prompts.length,
    kept: session.decisions.filter((entry) => entry.kept).length,
    rejected: session.decisions.filter((entry) => !entry.kept).length,
    untested: session.untested,
    runs: session.events.filter((entry) => entry.kind === "run").length,
    tests: session.results && {
      passed: session.results.filter((result) => result.passed).length,
      failed: session.results.filter((result) => !result.passed).length,
    },
  };
}
