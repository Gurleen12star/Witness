import { FILE_NAMES, type FileName } from "@witness/shared";
import { useState } from "react";
import { PlainEditor } from "./editor/PlainEditor";
import { FlowchartView } from "./flow/FlowchartView";
import type { EditorState } from "./Workspace";

type Props = {
  editor: EditorState;
  onChange: (next: EditorState) => void;
  mode: "lesson" | "task";
  locked: boolean;
};

/** The middle column: the files, the flowchart beside them and the output below. */
export function CodeArea({ editor, onChange, mode, locked }: Props) {
  const names = FILE_NAMES.filter((name) => editor.files[name] !== undefined);
  const [active, setActive] = useState<FileName>(names[0] ?? "index.html");
  const file = names.includes(active) ? active : (names[0] ?? "index.html");

  return (
    <div className="flex h-full min-h-0 flex-col" data-tour="code">
      <div
        role="tablist"
        aria-label="Files"
        className="flex h-11 shrink-0 items-end gap-1 overflow-x-auto border-b border-line bg-surface px-2"
      >
        {names.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={name === file}
            onClick={() => setActive(name)}
            className="h-9 shrink-0 rounded-t-md border border-b-0 border-transparent px-3 font-mono text-[0.8125rem] text-muted aria-selected:border-line aria-selected:bg-canvas aria-selected:text-ink"
          >
            {name}
          </button>
        ))}
      </div>
      <div className="@container flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col @2xl:flex-row">
          <div role="tabpanel" aria-label={file} className="min-h-0 min-w-0 flex-1">
            <PlainEditor
              value={editor.files[file] ?? ""}
              onChange={(value) =>
                onChange({ ...editor, files: { ...editor.files, [file]: value } })
              }
              label={`${file} editor`}
              readOnly={locked}
              fontSize={14}
            />
          </div>
          {editor.flowchart && (
            <aside
              aria-label="Flowchart"
              className="max-h-[40%] min-h-0 shrink-0 overflow-auto border-t border-line bg-surface p-3 @2xl:max-h-none @2xl:w-[42%] @2xl:border-t-0 @2xl:border-l"
            >
              <FlowchartView chart={editor.flowchart} />
            </aside>
          )}
        </div>
        <section
          aria-label="Output"
          data-tour="output"
          className="h-36 shrink-0 border-t border-line bg-canvas p-3 text-[0.875rem] text-muted"
        >
          {mode === "task"
            ? "Run your code to check it against the tests."
            : "Run your code to see it here."}
        </section>
      </div>
    </div>
  );
}
