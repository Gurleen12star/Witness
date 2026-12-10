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
import { RichText } from "./RichText";

// Only Git lessons have a terminal, and it brings its own Git: loaded when one appears.
const GitTerminal = lazy(() =>
  import("./GitTerminal").then((module) => ({ default: module.GitTerminal })),
);

type Props = {
  blocks: Block[];
  /** Check questions already answered correctly. */
  answered: ReadonlySet<string>;
  onAnswered: (checkId: string) => void;
  /** Puts code into the editor, to run and change. */
  onTry: (files: Files, flowchart?: Flowchart) => void;
};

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
};

const tryButton =
  "inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong bg-canvas px-2.5 text-[0.8125rem] font-medium text-ink transition-colors hover:border-ink";

/** A lesson's blocks, in order. */
export function LessonBlocks({ blocks, answered, onAnswered, onTry }: Props) {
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
            return (
              <h3 key={index} className="mt-2 text-[1.0625rem] font-semibold text-ink">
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
          case "check":
            return (
              <CheckQuestion
                key={block.id}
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
