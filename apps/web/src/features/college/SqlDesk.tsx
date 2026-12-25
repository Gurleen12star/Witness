import type { Lab } from "@witness/content/college";
import { useState } from "react";
import { CodeArea } from "@/features/workspace/CodeArea";
import type { LearnSource } from "@/features/workspace/source";
import type { EditorState } from "@/features/workspace/Workspace";
import type { LabWork } from "./store";

const START = "-- Create your tables, put rows in, then ask your question.\n";

/** A database lab: the workspace's own editor with a real database behind Run. */
export function SqlDesk({
  source,
  lab,
  work,
  put,
}: {
  source: LearnSource;
  lab: Lab;
  work: LabWork;
  put: (patch: Partial<LabWork>) => void;
}) {
  const [editor, setEditor] = useState<EditorState>(() => ({
    files: { "answer.sql": work.code ?? START },
    flowchart: null,
    given: false,
  }));
  const [shown, setShown] = useState(false);
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <CodeArea
        editor={editor}
        onChange={(next) => {
          setEditor(next);
          put({ code: next.files["answer.sql"] ?? "", language: "sql" });
        }}
        mode="lesson"
        refId={null}
        task={null}
        source={source}
        fontSize={14}
      />
      {lab.code && (
        <details
          className="max-h-[45%] shrink-0 overflow-y-auto border-t border-line px-4 py-3"
          open={shown}
          onToggle={(event) => setShown(event.currentTarget.open)}
        >
          <summary className="cursor-pointer text-[0.875rem] font-medium">
            Stuck? See a finished script
          </summary>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-[var(--code-bg)] p-3 font-mono text-[0.8125rem]">
            {lab.code}
          </pre>
        </details>
      )}
    </div>
  );
}
