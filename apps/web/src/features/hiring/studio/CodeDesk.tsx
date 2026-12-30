import type { PublicTask } from "@witness/content";
import { SOLVE_FILE, type Files } from "@witness/shared";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { LessonBlocks } from "@/features/workspace/blocks/LessonBlocks";
import { CodeArea, type CodeAreaControls } from "@/features/workspace/CodeArea";
import { firstFiles, preferredLanguage, SOLVE_NAMES } from "@/features/workspace/solve-in";
import type { LearnSource } from "@/features/workspace/source";
import { ExampleCards } from "@/features/workspace/statement/StatementParts";
import type { EditorState } from "@/features/workspace/Workspace";

export type CodeDeskControls = {
  /** Runs every test of the problem and answers how many passed. */
  submit: () => Promise<{ passed: number; total: number; code: string } | null>;
};

const PAD: Record<string, string> = {
  "main.py": "# Write what you'd show the interviewer.\n",
  "script.js": "// Write what you'd show the interviewer.\n",
  "main.cpp":
    "#include <iostream>\nusing namespace std;\n\nint main() {\n  // Write what you'd show the interviewer.\n  return 0;\n}\n",
  "Main.java":
    "public class Main {\n  public static void main(String[] args) {\n    // Write what you'd show the interviewer.\n  }\n}\n",
};
const PAD_NAME: Record<string, string> = {
  "main.py": "Python",
  "script.js": "JavaScript",
  "main.cpp": "C++",
  "Main.java": "Java",
};

/** The editor of an interview: a problem with tests when the question has one, a pad otherwise. */
export function CodeDesk({
  source,
  taskId,
  onCode,
  onPaste,
  onAsk,
  controls,
}: {
  source: LearnSource;
  taskId?: string | undefined;
  onCode: (code: string) => void;
  onPaste: () => void;
  /** Asks something about the work. False when it isn't a good moment. */
  onAsk?: ((text: string) => boolean) | undefined;
  controls: Ref<CodeDeskControls>;
}) {
  const [task, setTask] = useState<PublicTask | null>(null);
  const [problem, setProblem] = useState(false);
  const [editor, setEditor] = useState<EditorState>(() => {
    const file = SOLVE_FILE[preferredLanguage()];
    const name = file in PAD ? file : "main.py";
    return { files: { [name]: PAD[name] ?? "" } as Files, flowchart: null, given: false };
  });
  const area = useRef<CodeAreaControls>(null);
  useEffect(() => {
    if (!taskId) return;
    let live = true;
    source.task(taskId).then(
      ({ task: found }) => {
        if (!live) return;
        setTask(found);
        setEditor({ files: firstFiles(found), flowchart: null, given: false });
      },
      () => live && setProblem(true),
    );
    return () => {
      live = false;
    };
  }, [source, taskId]);
  useImperativeHandle(controls, () => ({
    submit: async () => {
      if (!task) return null;
      const browser = await area.current?.runForSubmit();
      const outcome = await source.submit(
        task.id,
        { files: editor.files, flowchart: null },
        browser?.results ?? [],
      );
      area.current?.showSubmission(outcome.results);
      return {
        passed: outcome.results.filter((result) => result.passed).length,
        total: outcome.results.length,
        code: Object.values(editor.files).join("\n"),
      };
    },
  }));
  // Witty reads along: once when the writing starts, and once more after a long silence.
  const watch = useRef({ asked: 0, changed: 0 });
  const [begun, setBegun] = useState(false);
  const ask = useRef(onAsk);
  useEffect(() => {
    ask.current = onAsk;
  }, [onAsk]);
  useEffect(() => {
    if (!taskId) return;
    const seen = watch.current;
    const opened = Date.now();
    seen.changed = opened;
    const timer = window.setInterval(() => {
      const now = Date.now();
      const quiet = (now - seen.changed) / 1000;
      if (seen.asked === 0 && begun && now - opened > 40_000 && quiet > 4) {
        if (ask.current?.("Before you go further: what's your idea, in a sentence or two?"))
          seen.asked = 1;
      } else if (seen.asked < 2 && quiet > 100) {
        if (ask.current?.("Tell me where you are. What are you thinking about right now?"))
          seen.asked = 2;
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [taskId, begun]);
  const file = Object.keys(editor.files)[0] ?? "main.py";
  if (problem)
    return (
      <p className="p-4 text-muted">The problem couldn't be opened. Answer in words instead.</p>
    );
  if (taskId && !task) return <p className="p-4 text-muted">Opening the problem…</p>;
  return (
    <div className="flex min-h-[32rem] min-w-0 flex-1 flex-col lg:min-h-0">
      {!task && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-3 py-2">
          {Object.keys(PAD).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === file}
              onClick={() => {
                if (name !== file)
                  setEditor({ files: { [name]: PAD[name] ?? "" }, flowchart: null, given: false });
              }}
              className="h-8 rounded-md px-2.5 text-[0.8125rem] font-medium text-muted hover:text-ink aria-pressed:bg-surface-strong aria-pressed:text-ink"
            >
              {PAD_NAME[name] ?? SOLVE_NAMES.python}
            </button>
          ))}
          <span className="ml-auto text-[0.75rem] text-muted max-sm:hidden">
            Witty reads this with your answer.
          </span>
        </div>
      )}
      <CodeArea
        key={task?.id ?? file}
        editor={editor}
        onChange={(next) => {
          setEditor(next);
          watch.current.changed = Date.now();
          setBegun(true);
          onCode(Object.values(next.files).join("\n"));
        }}
        mode={task ? "task" : "lesson"}
        refId={null}
        task={task}
        source={source}
        fontSize={14}
        onPasteBlocked={onPaste}
        controls={area}
      />
    </div>
  );
}

/** The problem's own words, for the side of the question. */
export function TaskText({ source, taskId }: { source: LearnSource; taskId: string }) {
  const [task, setTask] = useState<PublicTask | null>(null);
  useEffect(() => {
    let live = true;
    source.task(taskId).then(
      ({ task: found }) => live && setTask(found),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [source, taskId]);
  if (!task) return null;
  return (
    <div className="mt-3 min-w-0">
      <p className="font-semibold">{task.title}</p>
      <div className="mt-1.5">
        <LessonBlocks
          blocks={task.statement}
          answered={new Set()}
          onAnswered={() => undefined}
          onTry={() => undefined}
        />
      </div>
      {task.solve && <ExampleCards examples={task.examples} />}
    </div>
  );
}
