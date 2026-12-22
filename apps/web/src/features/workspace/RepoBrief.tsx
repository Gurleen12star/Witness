import type { Files } from "@witness/shared";
import type { PublicTask, TaskProgress } from "@witness/content";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { LessonBlocks } from "./blocks/LessonBlocks";
import { RichText } from "./blocks/RichText";
import { FileIcon } from "./CodeArea";
import { Difficulty } from "./CourseDrawer";
import { Playground } from "./Playground";
import { RepoArchitecture } from "./RepoArchitecture";

type Block = PublicTask["statement"][number];

/** One request a supplied check makes, read from the check itself. */
type Call = { method: string; path: string; status: number | null };

/** The request behind a check, when the check is an HTTP call to the app. */
function callOf(check: PublicTask["visibleChecks"][number]): Call | null {
  const raw = check as unknown as { fn?: unknown; args?: unknown; expected?: unknown };
  if (raw.fn !== "__req" || !Array.isArray(raw.args)) return null;
  const [method, path] = raw.args as unknown[];
  if (typeof method !== "string" || typeof path !== "string") return null;
  const expected = raw.expected as { status?: unknown } | null | undefined;
  return {
    method: method.toUpperCase(),
    path,
    status: typeof expected?.status === "number" ? expected.status : null,
  };
}

/** A path as a route: ids become `:id`, and a query keeps only its keys. */
function routeOf(path: string): string {
  const [base = "", query] = path.split("?");
  const route = base
    .split("/")
    .map((part) => (/^\d+$/.test(part) ? ":id" : part))
    .join("/");
  if (!query) return route;
  const keys = [...new Set(query.split("&").map((pair) => pair.split("=")[0] ?? ""))].filter(
    Boolean,
  );
  return keys.length ? `${route}?${keys.map((key) => `${key}=…`).join("&")}` : route;
}

const METHOD_TONE: Record<string, string> = {
  GET: "text-success",
  POST: "text-signal",
  PUT: "text-code-function",
  PATCH: "text-code-function",
  DELETE: "text-code-keyword",
};

function Method({ name }: { name: string }) {
  return (
    <span
      className={`inline-block w-14 shrink-0 font-mono text-[0.6875rem] font-semibold tracking-wide ${METHOD_TONE[name] ?? "text-muted"}`}
    >
      {name}
    </span>
  );
}

/** The statement, split where its headings are. */
function sectionsOf(blocks: readonly Block[]) {
  const intro: Block[] = [];
  const sections: { title: string; blocks: Block[] }[] = [];
  for (const block of blocks) {
    if (block.type === "h") sections.push({ title: block.text, blocks: [] });
    else if (sections.length) sections[sections.length - 1]?.blocks.push(block);
    else intro.push(block);
  }
  return { intro, sections };
}

/**
 * The statement as the brief shows it: the ticket's lists become numbered requirements (R1, R2…
 * across the whole ticket), and a list of files becomes the repository's map.
 */
function briefOf(blocks: readonly Block[]) {
  const split = sectionsOf(blocks);
  let count = 0;
  const sections = [];
  for (const section of split.sections) {
    const files = section.blocks.flatMap((block) =>
      block.type === "list" ? block.items.map(fileLine) : [null],
    );
    const isMap = files.length > 0 && files.every(Boolean);
    const isTicket = /ticket|task|change/i.test(section.title) && !isMap;
    const starts: number[] = [];
    for (const block of section.blocks) {
      starts.push(count);
      if (isTicket && block.type === "list") count += block.items.length;
    }
    sections.push({ ...section, files, isMap, isTicket, starts });
  }
  return { intro: split.intro, sections };
}

/** A file the statement describes: "`routes/loans.js`: what it holds". */
function fileLine(item: string): { path: string; about: string } | null {
  const match = /^`([^`]+)`:\s*(.*)$/.exec(item);
  return match?.[1] ? { path: match[1], about: match[2] ?? "" } : null;
}

function Heading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-[0.8125rem] font-semibold text-ink">
      {children}
    </h2>
  );
}

type Props = {
  task: PublicTask;
  progress: TaskProgress;
  /** Opens a file of the repository in the editor. */
  onOpenFile: (path: string) => void;
  /** The latest submission's card, and the way to all of them. */
  submissions: ReactNode;
  /** Whether the student has submitted at least once. */
  submitted: boolean;
  /** Hints taken, and the step-by-step help. */
  help: ReactNode;
  /** The repository's files as they are now, for the architecture view. */
  files: Files;
  /** "test": the timed round, where the step-by-step help is hidden. */
  round?: "practice" | "test";
};

type BriefTab = "description" | "architecture" | "playground" | "submissions";
const TAB_LABEL: Record<BriefTab, string> = {
  description: "Description",
  architecture: "Architecture",
  playground: "Playground",
  submissions: "Submissions",
};

/**
 * A repo round's brief, beside the editor: the ticket as numbered requirements, the API the
 * checks call, the checks themselves and a map of the repository. Submissions sit in a tab.
 */
export function RepoBrief({
  task,
  progress,
  onOpenFile,
  submissions,
  submitted,
  help,
  files,
  round = "practice",
}: Props) {
  const ids = useId();
  const [tab, setTab] = useState<BriefTab>("description");
  const { intro, sections } = useMemo(() => briefOf(task.statement), [task.statement]);
  const calls = useMemo(
    () => task.visibleChecks.map((check) => ({ label: check.label, call: callOf(check) })),
    [task.visibleChecks],
  );
  const routes = useMemo(() => {
    const seen = new Map<string, Call>();
    for (const { call } of calls) {
      if (!call) continue;
      const key = `${call.method} ${routeOf(call.path)}`;
      if (!seen.has(key)) seen.set(key, { ...call, path: routeOf(call.path) });
    }
    return [...seen.values()];
  }, [calls]);

  const [reading, setReading] = useState(false);
  const renderDescription = (inDialog: boolean) => (
    <article aria-labelledby={inDialog ? `${ids}-read-title` : "task-title"} className="min-w-0">
      <header>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.75rem] text-muted">
          <Difficulty level={task.difficulty} />
          <span aria-hidden="true">·</span>
          <span>{task.points} points</span>
          {progress.solved && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-success">Solved, {progress.bestPoints} points</span>
            </>
          )}
        </p>
        <h1
          id={inDialog ? `${ids}-read-title` : "task-title"}
          tabIndex={-1}
          className="mt-1.5 text-[1.25rem] leading-snug font-semibold tracking-[-0.01em] text-balance text-ink outline-none"
        >
          {task.title}
        </h1>
      </header>

      {!inDialog && (
        <button
          type="button"
          onClick={() => setReading(true)}
          className="mt-2.5 inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-strong px-2.5 text-[0.75rem] font-semibold hover:border-ink"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 4.5h5.5a2 2 0 0 1 2 2V16a1.5 1.5 0 0 0-1.5-1.5H3zM17 4.5h-5.5a2 2 0 0 0-2 2V16a1.5 1.5 0 0 1 1.5-1.5H17z" />
          </svg>
          Read in full
        </button>
      )}
      {intro.length > 0 && (
        <div className="mt-3 text-ink/85">
          <LessonBlocks
            blocks={intro}
            answered={new Set()}
            onAnswered={() => undefined}
            onTry={() => undefined}
          />
        </div>
      )}

      {sections.map((section, index) => {
        const id = `${ids}-section-${index}`;
        const { files, isMap, isTicket } = section;
        return (
          <section key={id} aria-labelledby={id} className="mt-7">
            <Heading id={id}>{isTicket ? "Requirements" : section.title}</Heading>
            {isMap ? (
              <ul className="mt-2.5 grid gap-1">
                {files.map((file) =>
                  file ? (
                    <li key={file.path}>
                      <button
                        type="button"
                        onClick={() => onOpenFile(file.path)}
                        className="group grid w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-surface"
                      >
                        <span className="mt-0.5">
                          <FileIcon name={file.path} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-mono text-[0.8125rem] text-ink group-hover:text-signal">
                            {file.path}
                          </span>
                          <span className="block text-[0.75rem] break-words text-muted">
                            <RichText text={file.about} />
                          </span>
                        </span>
                      </button>
                    </li>
                  ) : null,
                )}
              </ul>
            ) : (
              <div className="mt-2.5 grid gap-2.5">
                {section.blocks.map((block, at) =>
                  block.type === "list" && isTicket ? (
                    <ol key={at} className="grid gap-2">
                      {block.items.map((item, n) => {
                        const requirement = (section.starts[at] ?? 0) + n + 1;
                        return (
                          <li
                            key={item}
                            className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 rounded-lg border border-line bg-surface/60 px-3 py-2.5"
                          >
                            <span className="font-mono text-[0.75rem] leading-[1.4rem] font-semibold text-signal">
                              R{requirement}
                            </span>
                            <span className="text-[0.875rem] leading-[1.4rem] break-words text-ink/90">
                              <RichText text={item} />
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  ) : (
                    <div key={at} className="text-[0.875rem] [&_p]:text-[0.875rem]">
                      <LessonBlocks
                        blocks={[block]}
                        answered={new Set()}
                        onAnswered={() => undefined}
                        onTry={() => undefined}
                      />
                    </div>
                  ),
                )}
              </div>
            )}
          </section>
        );
      })}

      {routes.length > 0 && (
        <section aria-labelledby={`${ids}-api`} className="mt-7">
          <Heading id={`${ids}-api`}>API contract</Heading>
          <ul className="mt-2.5 divide-y divide-line overflow-hidden rounded-lg border border-line">
            {routes.map((route) => (
              <li
                key={`${route.method} ${route.path}`}
                className="flex min-w-0 items-center px-3 py-2"
              >
                <Method name={route.method} />
                <code className="min-w-0 truncate font-mono text-[0.8125rem] text-ink">
                  {route.path}
                </code>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby={`${ids}-checks`} className="mt-7">
        <Heading id={`${ids}-checks`}>Supplied checks</Heading>
        <p className="mt-0.5 text-[0.75rem] text-muted">
          Run checks runs these. Submit adds hidden checks too.
        </p>
        <ul className="mt-2.5 grid gap-1.5">
          {calls.map(({ label, call }) => (
            <li key={label} className="rounded-lg border border-line px-3 py-2 text-[0.8125rem]">
              <span className="block break-words text-ink">{label}</span>
              {call && (
                <span className="mt-1 flex min-w-0 items-center gap-1.5 font-mono text-[0.6875rem] text-muted">
                  <span className="shrink-0">{call.method}</span>
                  <span className="min-w-0 truncate">{call.path}</span>
                  {call.status !== null && (
                    <span className="ml-auto shrink-0 rounded bg-surface px-1.5 py-px text-ink/80">
                      {call.status}
                    </span>
                  )}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {round === "practice" ? (
        <div className="mt-7">{help}</div>
      ) : (
        <p className="mt-7 rounded-lg border border-line bg-surface/60 px-3 py-2.5 text-[0.8125rem] text-muted">
          Test mode: the step-by-step help is off, and the assistant only explains. Switch to
          practice any time from the round's page.
        </p>
      )}
    </article>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      {reading && (
        <ReadingView title={task.title} onClose={() => setReading(false)}>
          {renderDescription(true)}
        </ReadingView>
      )}
      <div
        role="tablist"
        aria-label="Round"
        className="flex shrink-0 gap-0.5 overflow-x-auto border-b border-line px-2 [scrollbar-width:none]"
      >
        {(["description", "architecture", "playground", "submissions"] as const).map((entry) => (
          <button
            key={entry}
            id={`${ids}-${entry}`}
            type="button"
            role="tab"
            aria-selected={tab === entry}
            aria-controls={`${ids}-panel`}
            onClick={() => setTab(entry)}
            className="relative inline-flex h-11 shrink-0 items-center gap-1.5 px-1.5 text-[0.8125rem] font-semibold text-muted transition-colors hover:text-ink aria-selected:text-ink aria-selected:after:absolute aria-selected:after:inset-x-2 aria-selected:after:bottom-0 aria-selected:after:h-0.5 aria-selected:after:rounded-full aria-selected:after:bg-signal"
          >
            {TAB_LABEL[entry]}
            {entry === "submissions" && progress.solved && (
              <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            )}
          </button>
        ))}
      </div>

      <div
        id={`${ids}-panel`}
        role="tabpanel"
        aria-labelledby={`${ids}-${tab}`}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5"
      >
        {tab === "architecture" ? (
          <RepoArchitecture files={files} routes={routes} onOpenFile={onOpenFile} />
        ) : tab === "playground" ? (
          <Playground storageKey={`witness-playground-${task.id}`} />
        ) : tab === "submissions" ? (
          <div className="min-w-0">
            {!submitted ? (
              <div className="rounded-xl border border-dashed border-line-strong p-5 text-center">
                <p className="font-medium text-ink">Nothing submitted yet</p>
                <p className="mx-auto mt-1 max-w-[34ch] text-[0.8125rem] text-muted">
                  Run the checks while you work. Submit grades your change against hidden checks
                  too.
                </p>
              </div>
            ) : (
              submissions
            )}
          </div>
        ) : (
          renderDescription(false)
        )}
      </div>
    </div>
  );
}

/** The round's description at a comfortable reading width, over the workspace. */
function ReadingView({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, [onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Description: ${title}`}
      className="reading-view fixed inset-0 z-[70] overflow-y-auto bg-canvas/95 backdrop-blur-sm"
    >
      <div className="mx-auto max-w-[46rem] px-5 py-8 text-[1rem] sm:px-8">
        <div className="mb-4 flex justify-end">
          <button
            ref={close}
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink"
          >
            Back to the round
          </button>
        </div>
        <div className="rounded-2xl border border-line bg-canvas p-6 shadow-[0_24px_48px_-32px_rgb(0_0_0/0.45)] sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
