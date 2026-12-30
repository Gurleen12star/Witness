import { loadRoom } from "@witness/content/rooms";
import { loadSim, type PublicSim } from "@witness/content/sims";
import { type AiFluency, aiFluency, type SimRound, type Task } from "@witness/shared";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { useRunner } from "@/features/sim/runner";
import { newSession, useSession } from "@/features/sim/session";
import { useWebRunner } from "@/features/sim/web-runner";
import { Workbench } from "@/features/sim/Workbench";
import { warmPython } from "@/features/python/runtime";
import { RichText } from "@/features/workspace/blocks/RichText";
import type { LearnSource } from "@/features/workspace/source";
import type { Handed } from "./CodeDesk";
import type { Solved } from "./use-interview";

export type RepoDeskControls = {
  /** Runs every test, hidden ones on the server, and says how the work was done. */
  submit: () => Promise<(Handed & Pick<Solved, "probes"> & { ai: AiFluency | null }) | null>;
};
type Props = {
  source: LearnSource;
  repo: string;
  /** Hints and a checked design, as in practice. */
  help: boolean;
  controls: Ref<RepoDeskControls>;
};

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
export function RepoTicket({ repo }: { repo: string }) {
  const room = useRoom(repo);
  if (!room || room === "failed") return null;
  const { round } = room;
  const { question } = round;
  return (
    <div className="min-w-0 px-5 py-6 sm:px-7">
      <h1 className="text-[1.5rem] leading-tight font-semibold text-balance">{round.title}</h1>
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
          <h2 className="text-[1.0625rem] font-semibold">{title}</h2>
          <ul className="mt-1.5 grid list-disc gap-1.5 pl-5 text-[0.9375rem] marker:text-signal">
            {list.map((text, i) => (
              <li key={i} className="text-pretty">
                <RichText text={text} />
              </li>
            ))}
          </ul>
        </div>
      ))}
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

function Desk({ source, round, task, help, controls }: Props & { round: SimRound; task: Task }) {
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

  const latest = useRef(session);
  useEffect(() => {
    latest.current = session;
  }, [session]);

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
        results: outcome.results,
        probes: round.defend
          .slice(0, 3)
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
