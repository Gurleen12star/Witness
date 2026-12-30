import type { PublicTask } from "@witness/content";
import { SOLVE_FILE, type CheckResult, type Files, type SolveIn } from "@witness/shared";
import { useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { CodeArea, type CodeAreaControls } from "@/features/workspace/CodeArea";
import { firstFiles, preferredLanguage, SOLVE_NAMES } from "@/features/workspace/solve-in";
import type { LearnSource } from "@/features/workspace/source";
import type { EditorState } from "@/features/workspace/Workspace";

/** What a submission gave: every test, hidden ones too, and the code. */
export type Handed = { passed: number; total: number; code: string; results: CheckResult[] };
export type CodeDeskControls = {
  /** Runs every test of the problem and answers how many passed. */
  submit: () => Promise<Handed | null>;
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
  task = null,
  language,
  kept,
  onCode,
  onFiles,
  onPaste,
  actions,
  controls,
}: {
  source: LearnSource;
  task?: PublicTask | null;
  /** What it opens in until the student has chosen a language. */
  language?: SolveIn | undefined;
  /** The student's work from before, when a problem is tried again. */
  kept?: Files | undefined;
  onCode: (code: string) => void;
  onFiles?: (files: Files) => void;
  onPaste: () => void;
  /** Buttons beside Run. */
  actions?: ReactNode;
  controls?: Ref<CodeDeskControls>;
}) {
  const [editor, setEditor] = useState<EditorState>(() => {
    if (task) return { files: kept ?? firstFiles(task, language), flowchart: null, given: false };
    const file = SOLVE_FILE[preferredLanguage()];
    const name = file in PAD ? file : "main.py";
    return { files: { [name]: PAD[name] ?? "" } as Files, flowchart: null, given: false };
  });
  const area = useRef<CodeAreaControls>(null);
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
        results: outcome.results,
      };
    },
  }));
  const file = Object.keys(editor.files)[0] ?? "main.py";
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
          onCode(Object.values(next.files).join("\n"));
          onFiles?.(next.files);
        }}
        mode={task ? "task" : "lesson"}
        refId={null}
        task={task}
        source={source}
        fontSize={14}
        onPasteBlocked={onPaste}
        actions={actions}
        controls={area}
      />
    </div>
  );
}
