import type { BoardEntry, ProjectResult, ProjectSpec, ProjectSummary } from "@witness/shared";
import { higherIsBetter, projectById } from "@witness/shared";
import { useEffect, useRef, useState } from "react";
import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Panel } from "@/features/dashboard/parts";
import type { LearnSource } from "@/features/workspace/source";
import { courseById, type AiRoute } from "./model";
import { Tag, ViewHead } from "./parts";
import { primaryButton, quietButton } from "./styles";

const METRIC: Record<ProjectSpec["metric"], string> = {
  accuracy: "Accuracy",
  f1: "F1 score",
  rmse: "RMSE (lower is better)",
};

const formatScore = (project: ProjectSpec, value: number) =>
  project.metric === "rmse" ? value.toFixed(2) : `${(value * 100).toFixed(1)}%`;

/** The project cards at the top of Practice. */
export function ProjectCards({
  projects,
  onNavigate,
}: {
  projects: ProjectSummary[];
  onNavigate: (route: AiRoute) => void;
}) {
  return (
    <ul className="glow-grid grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {projects.map((summary, i) => {
        const spec = projectById(summary.id);
        if (!spec) return null;
        return (
          <GlowCard
            as="li"
            key={spec.id}
            style={{ "--i": i } as React.CSSProperties}
            className={`ai-rise min-w-0 rounded-2xl border bg-canvas ${summary.done ? "border-success/50" : "border-line hover:border-line-strong"}`}
          >
            <button
              type="button"
              onClick={() => onNavigate({ tab: "practice", project: spec.id })}
              className="grid h-full w-full gap-2 rounded-2xl p-4 text-left sm:p-5"
            >
              <span className="flex flex-wrap gap-1.5">
                {spec.gpu && <Tag tone="signal">Free GPU</Tag>}
                {summary.done && <Tag tone="success">Target reached</Tag>}
              </span>
              <span className="font-semibold break-words" data-title-bounds>
                <GlowTitle text={spec.title} />
              </span>
              <span className="line-clamp-2 text-[0.8125rem] text-muted">{spec.summary}</span>
              <span className="mt-auto text-[0.75rem] text-muted tabular-nums">
                {summary.best === null
                  ? `${METRIC[spec.metric]}, target ${formatScore(spec, spec.target)}`
                  : `Your best ${formatScore(spec, summary.best)} in ${summary.attempts} ${summary.attempts === 1 ? "try" : "tries"}`}
              </span>
            </button>
          </GlowCard>
        );
      })}
    </ul>
  );
}

/** One project: the brief, the data, the upload and the leaderboard. */
export function ProjectView({
  id,
  source,
  onNavigate,
}: {
  id: string;
  source: LearnSource;
  onNavigate: (route: AiRoute) => void;
}) {
  const spec = projectById(id);
  const [board, setBoard] = useState<BoardEntry[] | null>(null);
  const [result, setResult] = useState<ProjectResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"train" | "test" | "submit" | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    source.ai.leaderboard(id).then(
      (rows) => live && setBoard(rows),
      () => live && setBoard([]),
    );
    return () => {
      live = false;
    };
  }, [id, source]);

  if (!spec) {
    return (
      <div className="grid gap-3 py-10 text-center">
        <h1 tabIndex={-1} data-view-heading className="text-[1.5rem] font-semibold outline-none">
          There&apos;s no such project
        </h1>
        <div>
          <button
            type="button"
            className={quietButton}
            onClick={() => onNavigate({ tab: "practice" })}
          >
            Back to practice
          </button>
        </div>
      </div>
    );
  }

  async function download(part: "train" | "test") {
    if (!spec) return;
    setBusy(part);
    setError(null);
    try {
      const text = await source.ai.projectFile(spec.id, part);
      const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${spec.id}-${part}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The file didn't download.");
    } finally {
      setBusy(null);
    }
  }

  async function upload(file: File) {
    if (!spec) return;
    setBusy("submit");
    setError(null);
    try {
      const scored = await source.ai.submitProject(spec.id, await file.text());
      setResult(scored);
      setBoard(await source.ai.leaderboard(spec.id));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "That file couldn't be scored.");
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  const course = courseById(spec.course);
  return (
    <div className="grid min-w-0 gap-6">
      <ViewHead
        eyebrow={
          <button
            type="button"
            className="font-medium hover:text-ink"
            onClick={() => onNavigate({ tab: "practice" })}
          >
            ← Practice
          </button>
        }
        title={spec.title}
        lead={spec.summary}
        action={
          <div className="flex flex-wrap gap-2">
            <Tag>{METRIC[spec.metric]}</Tag>
            <Tag tone="signal">Target {formatScore(spec, spec.target)}</Tag>
          </div>
        }
      />
      <div className="grid min-w-0 gap-4 lg:grid-cols-12 lg:gap-5">
        <Panel
          className="grid content-start gap-5 p-5 sm:p-6 lg:col-span-7"
          delay={1}
          label="The brief"
        >
          <HoverHeading className="text-[1.125rem] font-semibold">What to do</HoverHeading>
          <ol className="grid gap-3">
            {spec.brief.map((step, i) => (
              <li key={step} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-3">
                <span className="grid size-7 place-items-center rounded-full border border-line-strong font-mono text-[0.75rem] font-semibold">
                  {i + 1}
                </span>
                <span className="min-w-0 pt-0.5 text-[0.9375rem]">{step}</span>
              </li>
            ))}
          </ol>
          <div className="grid gap-2 rounded-xl bg-surface p-4 text-[0.875rem]">
            <p className="font-semibold">Where to train</p>
            <p className="text-muted">
              {spec.gpu
                ? "This one benefits from a GPU. Open a new notebook on Google Colab or Kaggle, switch the accelerator to GPU, and upload both files to it. Both are free."
                : "A laptop is plenty. Use Jupyter, VS Code, or a free Colab or Kaggle notebook."}{" "}
              {course ? `It practises ${course.title}.` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={quietButton}
              disabled={busy !== null}
              onClick={() => void download("train")}
            >
              {busy === "train"
                ? "Preparing…"
                : `Training data (${spec.trainRows.toLocaleString("en-IN")} rows)`}
            </button>
            <button
              type="button"
              className={quietButton}
              disabled={busy !== null}
              onClick={() => void download("test")}
            >
              {busy === "test"
                ? "Preparing…"
                : `Test data (${spec.testRows.toLocaleString("en-IN")} rows)`}
            </button>
          </div>
        </Panel>
        <div className="grid min-w-0 content-start gap-4 lg:col-span-5">
          <Panel className="grid gap-3 p-5" delay={2} label="Upload predictions">
            <HoverHeading className="text-[1.125rem] font-semibold">
              Upload predictions
            </HoverHeading>
            <p className="text-[0.875rem] text-muted">
              A CSV with a header line, then <code className="font-mono">id,prediction</code> for
              all {spec.testRows.toLocaleString("en-IN")} test rows.
            </p>
            <input
              ref={input}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              id="project-upload"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void upload(file);
              }}
            />
            <label htmlFor="project-upload" className={`${primaryButton} w-fit cursor-pointer`}>
              {busy === "submit" ? "Scoring…" : "Choose a predictions file"}
            </label>
            <div aria-live="polite" className="grid gap-2">
              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-signal/40 bg-signal-soft px-3 py-2 text-[0.875rem]"
                >
                  {error}
                </p>
              )}
              {result && (
                <div className="ai-rise grid grid-cols-3 gap-2">
                  <Score
                    label="This try"
                    value={formatScore(spec, result.score)}
                    tone={result.done ? "success" : "plain"}
                  />
                  <Score label="Your best" value={formatScore(spec, result.best)} />
                  <Score label="Rank" value={`#${result.rank}`} />
                </div>
              )}
              {result?.done && (
                <p className="text-[0.875rem] font-medium text-success">
                  Target reached. Put this project on your CV.
                </p>
              )}
            </div>
          </Panel>
          <Panel className="grid gap-3 p-5" delay={3} label="Leaderboard">
            <HoverHeading className="text-[1.125rem] font-semibold">Leaderboard</HoverHeading>
            {source.local && (
              <p className="text-[0.8125rem] text-muted">
                The preview keeps your own scores only. Sign in to compete.
              </p>
            )}
            {board === null ? (
              <div className="h-24 animate-pulse rounded-lg bg-surface" />
            ) : board.length === 0 ? (
              <p className="text-[0.875rem] text-muted">No scores yet. Be the first.</p>
            ) : (
              <ol className="grid gap-1">
                {board.map((row) => (
                  <li
                    key={`${row.rank}-${row.name}-${row.best}`}
                    className={`flex min-w-0 items-center gap-3 rounded-lg px-3 py-2 text-[0.875rem] ${row.me ? "bg-signal-soft" : "bg-surface"}`}
                  >
                    <span className="w-7 shrink-0 font-mono text-muted tabular-nums">
                      #{row.rank}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {row.me ? `${row.name} (you)` : row.name}
                    </span>
                    <span className="shrink-0 font-mono tabular-nums">
                      {formatScore(spec, row.best)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            <p className="text-[0.75rem] text-muted">
              {higherIsBetter(spec.metric) ? "Higher is better." : "Lower is better."} Scores use
              labels only Witness's server holds.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Score({
  label,
  value,
  tone = "plain",
}: {
  label: string;
  value: string;
  tone?: "plain" | "success";
}) {
  return (
    <div className="min-w-0 rounded-lg border border-line px-3 py-2">
      <p className="truncate text-[0.72rem] text-muted">{label}</p>
      <p
        className={`truncate font-mono text-[1rem] font-semibold tabular-nums ${tone === "success" ? "text-success" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}
