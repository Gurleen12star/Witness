import {
  ENTRY_FILE,
  type Block,
  type Files,
  type Flowchart,
  type RunLanguage,
} from "@witness/shared";
import type { CodeLanguage } from "../highlight";
import { lazy, Suspense } from "react";
import { FlowchartView } from "../flow/FlowchartView";
import { CheckQuestion } from "./CheckQuestion";
import { CodeBlock } from "./CodeBlock";
import { LessonFigure } from "./Figures";
import { Meaning, PartHeading, Videos } from "./LessonParts";
import { MathText } from "./MathText";
import { RichText } from "./RichText";
import { WrittenQuestion } from "./WrittenQuestion";
import { Definition, LessonTable } from "./Explain";
import { Diagram } from "./Diagram";
import type { ServerRun } from "../../python/PyCell";

// Only Git lessons have a terminal, and it brings its own Git: loaded when one appears.
const GitTerminal = lazy(() =>
  import("./GitTerminal").then((module) => ({ default: module.GitTerminal })),
);
// The labs and Python cells belong to the data and AI tracks: loaded when a lesson has one.
const Lab = lazy(() => import("../../labs/Lab").then((module) => ({ default: module.Lab })));
const EngineCell = lazy(() => import("./EngineCell").then((m) => ({ default: m.EngineCell })));
const ShellTerminal = lazy(() =>
  import("./ShellTerminal").then((m) => ({ default: m.ShellTerminal })),
);
const NetworkLab = lazy(() => import("./NetworkLab").then((m) => ({ default: m.NetworkLab })));
const BoardBlock = lazy(() => import("./BoardBlock").then((m) => ({ default: m.BoardBlock })));
// The parts of a textbook chapter: simulations, syntax cards, solved problems, exam questions.
const Textbook = lazy(() => import("./Textbook"));
const Playground = lazy(() => import("@/features/play/Playground"));
const PyCell = lazy(() =>
  import("../../python/PyCell").then((module) => ({ default: module.PyCell })),
);

type Props = {
  blocks: Block[];
  /** Check questions already answered correctly. */
  answered: ReadonlySet<string>;
  onAnswered: (checkId: string) => void;
  /** Puts code into the editor, to run and change. */
  onTry: (files: Files, flowchart?: Flowchart) => void;
  /** Python snippets run right in the lesson (the data and AI tracks) instead of the editor. */
  inlinePython?: boolean;
  /** Where an inline Python cell runs when the browser can't run Python. */
  serverRun?: ServerRun | undefined;
};

const loading = (what: string) => (
  <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[0.875rem] text-muted">
    Loading the {what}…
  </p>
);

/** How a runnable snippet is coloured in the lesson. */
const TRY_LANGUAGE: Record<RunLanguage, CodeLanguage> = {
  html: "html",
  javascript: "javascript",
  node: "javascript",
  react: "jsx",
  vue: "html",
  nextjs: "jsx",
  angular: "javascript",
  sql: "sql",
  mongo: "javascript",
  python: "python",
  java: "java",
  go: "go",
  csharp: "csharp",
  mysql: "sql",
  cpp: "cpp",
  excel: "excel",
  dax: "dax",
  shell: "shell",
};

const tryButton =
  "inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong bg-canvas px-2.5 text-[0.8125rem] font-medium text-ink transition-colors hover:border-ink";

/** A lesson's blocks, in order. */
export function LessonBlocks({
  blocks,
  answered,
  onAnswered,
  onTry,
  inlinePython = false,
  serverRun,
}: Props) {
  return (
    <div className="grid min-w-0 gap-4 text-[0.9375rem] leading-[1.7] text-ink/90">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "p":
            return (
              <p key={index} className="break-words">
                <RichText text={block.text} />
              </p>
            );
          case "h":
            if (block.kind)
              return (
                <div key={index} data-h className="scroll-mt-20">
                  <PartHeading kind={block.kind} text={block.text} />
                </div>
              );
            return (
              <h3
                key={index}
                data-h
                className="mt-3 scroll-mt-20 text-[1.1875rem] leading-snug font-semibold tracking-[-0.01em] text-ink"
              >
                <RichText text={block.text} />
              </h3>
            );
          case "list": {
            const items = block.items.map((item) => (
              <li key={item} className="break-words pl-1">
                <RichText text={item} />
              </li>
            ));
            return block.ordered ? (
              <ol key={index} className="grid list-decimal gap-1.5 pl-6 marker:text-muted">
                {items}
              </ol>
            ) : (
              <ul key={index} className="grid list-disc gap-1.5 pl-6 marker:text-muted">
                {items}
              </ul>
            );
          }
          case "code":
            return (
              <CodeBlock
                key={index}
                code={block.code}
                language={block.language}
                caption={block.caption}
              />
            );
          case "note":
            return (
              <aside
                key={index}
                className={`rounded-xl border-l-[3px] px-4 py-3 text-[0.9rem] ${
                  block.tone === "tip"
                    ? "border-success bg-success-soft"
                    : "border-signal bg-signal-soft"
                }`}
              >
                <p className="text-[0.75rem] font-semibold text-ink">
                  {block.tone === "tip" ? "Tip" : "Watch out"}
                </p>
                <p className="mt-0.5 break-words">
                  <RichText text={block.text} />
                </p>
              </aside>
            );
          case "figure":
            return <LessonFigure key={index} figure={block.figure} caption={block.caption} />;
          case "flowchart":
            return (
              <div key={index} className="rounded-xl border border-line bg-canvas p-3">
                <FlowchartView chart={block.chart} caption={block.caption} />
              </div>
            );
          case "tryit": {
            if (inlinePython && block.language === "python")
              return (
                <Suspense key={index} fallback={loading("Python cell")}>
                  <PyCell code={block.code} prompt={block.prompt} server={serverRun} />
                </Suspense>
              );
            if (block.language === "shell")
              return (
                <Suspense key={index} fallback={loading("terminal")}>
                  <ShellTerminal code={block.code} data={block.data} prompt={block.prompt} />
                </Suspense>
              );
            if (
              block.language === "excel" ||
              block.language === "dax" ||
              (inlinePython && block.language === "sql")
            )
              return (
                <Suspense key={index} fallback={loading("cell")}>
                  <EngineCell
                    language={block.language}
                    code={block.code}
                    data={block.data}
                    prompt={block.prompt}
                  />
                </Suspense>
              );
            const files: Files = { [ENTRY_FILE[block.language]]: block.code };
            return (
              <div key={index} className="grid gap-2">
                <CodeBlock
                  code={block.code}
                  language={TRY_LANGUAGE[block.language]}
                  caption="Try it"
                  action={
                    <button type="button" className={tryButton} onClick={() => onTry(files)}>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        className="size-3.5"
                        fill="currentColor"
                      >
                        <path d="M4.5 3v10l8-5z" />
                      </svg>
                      Open in editor
                    </button>
                  }
                />
                <p className="text-[0.875rem] text-muted">
                  <span className="font-medium text-ink">Your turn: </span>
                  <RichText text={block.prompt} />
                </p>
              </div>
            );
          }
          case "terminal":
            return (
              <Suspense
                key={index}
                fallback={<p className="text-[0.875rem] text-muted">Opening the terminal…</p>}
              >
                <GitTerminal
                  prompt={block.prompt}
                  files={block.files}
                  setup={block.setup}
                  setupNote={block.setupNote}
                  goals={block.done}
                />
              </Suspense>
            );
          case "lab":
            return (
              <Suspense key={index} fallback={loading("lab")}>
                <Lab lab={block.lab} goal={block.goal} caption={block.caption} />
              </Suspense>
            );
          case "network":
            return (
              <Suspense key={index} fallback={loading("network")}>
                <div className="@container min-w-0">
                  <NetworkLab block={block} />
                </div>
              </Suspense>
            );
          case "board":
            return (
              <Suspense key={index} fallback={loading("whiteboard")}>
                <BoardBlock block={block} />
              </Suspense>
            );
          case "formula": {
            // Formulas that follow each other share one box.
            if (blocks[index - 1]?.type === "formula") return null;
            const run: Extract<Block, { type: "formula" }>[] = [];
            for (let i = index; blocks[i]?.type === "formula"; i++)
              run.push(blocks[i] as Extract<Block, { type: "formula" }>);
            return (
              <div
                key={index}
                className="grid min-w-0 gap-3.5 rounded-xl border border-line bg-surface px-4 py-3.5"
              >
                {run.map((formula, i) => (
                  <figure key={i} className="min-w-0">
                    <p className="overflow-x-auto text-center font-serif text-[1.125rem] leading-relaxed whitespace-pre-wrap text-ink italic">
                      <MathText text={formula.text} />
                    </p>
                    {formula.caption && (
                      <figcaption className="mt-0.5 text-center text-[0.8125rem] text-muted not-italic">
                        <RichText text={formula.caption} />
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            );
          }
          case "table":
            return <LessonTable key={index} block={block} />;
          case "diagram":
            return <Diagram key={index} block={block} />;
          case "define":
            return <Definition key={index} block={block} />;
          case "steps":
            return (
              <ol key={index} className="grid min-w-0 gap-0">
                {block.items.map((item, i) => (
                  <li
                    key={item.title}
                    className="relative grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-3 pb-4 last:pb-0"
                  >
                    {i < block.items.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute left-[0.8125rem] top-7 bottom-0 w-px bg-line-strong"
                      />
                    )}
                    <span className="grid size-7 place-items-center rounded-full border border-line-strong bg-canvas font-mono text-[0.75rem] font-semibold text-ink">
                      {i + 1}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="font-semibold text-ink">{item.title}</p>
                      <p className="break-words text-ink/85">
                        <RichText text={item.text} />
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            );
          case "meaning":
            return <Meaning key={index} items={block.items} />;
          case "videos":
            return <Videos key={index} items={block.items} />;
          case "written":
            return (
              <WrittenQuestion
                key={block.id}
                block={block}
                done={answered.has(block.id)}
                onAnswered={onAnswered}
              />
            );
          case "play":
            return (
              <Suspense key={index} fallback={loading("playground")}>
                <Playground ids={block.ids} label="Play with it" />
              </Suspense>
            );
          case "sim":
          case "syntax":
          case "algorithm":
          case "worked":
          case "compare":
          case "life":
          case "tabs":
          case "exam":
          case "fields":
          case "gantt":
          case "sequence":
          case "layers":
          case "plot":
          case "recap":
          case "picture":
            return (
              <Suspense
                key={index}
                fallback={<div className="h-40 animate-pulse rounded-xl bg-surface" />}
              >
                <Textbook
                  block={block}
                  inner={(answer) => (
                    <LessonBlocks
                      blocks={answer}
                      answered={answered}
                      onAnswered={onAnswered}
                      onTry={onTry}
                      inlinePython={inlinePython}
                      serverRun={serverRun}
                    />
                  )}
                />
              </Suspense>
            );
          case "check":
            return (
              <CheckQuestion
                key={block.id}
                id={block.id}
                question={block.question}
                options={block.options}
                answer={block.answer}
                why={block.why}
                done={answered.has(block.id)}
                onCorrect={() => onAnswered(block.id)}
              />
            );
        }
      })}
    </div>
  );
}
