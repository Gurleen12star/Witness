import {
  codeLanguage,
  explainLine,
  LANGUAGE_NAME,
  outlineOf,
  type CodeLanguage,
} from "@witness/shared/lines";
import { librariesOf } from "@witness/shared/viva";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { RichText } from "@/features/workspace/blocks/RichText";
import { canSpeak, speak, stopSpeaking } from "@/features/workspace/coach/voice";
import { CodeEditor } from "@/features/workspace/editor/CodeEditor";
import type { LearnSource } from "@/features/workspace/source";
import type { EditorState } from "@/features/workspace/Workspace";
import type { SimLanguage } from "../simulate/trace";
import type { CollegeDesk } from "./CollegeTab";
import { makeZip } from "./make-zip";
import { FILE_OF, runProgram, type Ran } from "./run";
import type { Project } from "./store";

const Simulation = lazy(() =>
  import("../simulate/Simulation").then((m) => ({ default: m.Simulation })),
);

const CodeArea = lazy(() =>
  import("@/features/workspace/CodeArea").then((m) => ({ default: m.CodeArea })),
);

/** The page a file belongs to: the HTML with the styles and scripts of its folder. */
function pageOf(files: Record<string, string>, file: string) {
  const folder = file.includes("/") ? file.slice(0, file.lastIndexOf("/") + 1) : "";
  // Addresses such as `css/style.css` become the bare name the page runner knows.
  const html = (files[file] ?? "").replace(
    /((?:href|src)=["'])(?:\.?\.?\/)*(?:[\w-]+\/)*([\w.-]+\.(?:css|js))(["'])/gi,
    "$1$2$3",
  );
  const page: Record<string, string> = { "index.html": html };
  const from: Record<string, string> = html === files[file] ? { "index.html": file } : {};
  for (const [path, text] of Object.entries(files)) {
    const name = path.split("/").pop() ?? "";
    if (path.startsWith(folder) && /\.(css|js)$/i.test(name) && !(name in page)) {
      page[name] = text;
      from[name] = path;
    }
  }
  return { page, from };
}

/** A web page of the project in the workspace's own editor: Run shows it. */
function PageDesk({
  files,
  file,
  source,
  onFiles,
}: {
  files: Record<string, string>;
  file: string;
  source: LearnSource;
  onFiles: (changed: Record<string, string>) => void;
}) {
  const [{ page, from }] = useState(() => pageOf(files, file));
  const [editor, setEditor] = useState<EditorState>({ files: page, flowchart: null, given: false });
  return (
    <CodeArea
      editor={editor}
      onChange={(next) => {
        setEditor(next);
        const changed: Record<string, string> = {};
        for (const [name, text] of Object.entries(next.files)) {
          const path = from[name];
          if (path && text !== undefined && text !== files[path]) changed[path] = text;
        }
        if (Object.keys(changed).length) onFiles(changed);
      }}
      mode="lesson"
      refId={null}
      task={null}
      source={source}
      fontSize={14}
    />
  );
}

const RUNS: Partial<Record<CodeLanguage, SimLanguage>> = {
  python: "python",
  java: "java",
  c: "c",
  cpp: "cpp",
  javascript: "javascript",
};

type Folder = { name: string; path: string; folders: Folder[]; files: string[] };
/** The files as a tree: folders first, each in alphabetical order. */
function treeOf(paths: string[]): Folder {
  const root: Folder = { name: "", path: "", folders: [], files: [] };
  for (const path of [...paths].sort((a, b) => a.localeCompare(b))) {
    const parts = path.split("/");
    let at = root;
    for (const part of parts.slice(0, -1)) {
      let next = at.folders.find((folder) => folder.name === part);
      if (!next) {
        next = { name: part, path: `${at.path}${part}/`, folders: [], files: [] };
        at.folders.push(next);
      }
      at = next;
    }
    at.files.push(path);
  }
  return root;
}

/** The files a program needs around it: the others of its own language, by their bare names. */
function around(files: Record<string, string>, file: string, language: SimLanguage) {
  const main = FILE_OF[language];
  const out: Record<string, string> = { [main]: files[file] ?? "" };
  if (language !== "python") return out;
  const folder = file.includes("/") ? file.slice(0, file.lastIndexOf("/") + 1) : "";
  for (const [path, text] of Object.entries(files))
    if (
      path !== file &&
      path.startsWith(folder) &&
      /\.py$/.test(path) &&
      !path.slice(folder.length).includes("/")
    )
      out[path.slice(folder.length)] = text;
  return out;
}

const firstFile = (files: Record<string, string>) => {
  const paths = Object.keys(files);
  return (
    paths.find((path) =>
      /(^|\/)(main|app|index|server)\.(py|java|c|cpp|js|ts|tsx|jsx)$/i.test(path),
    ) ??
    paths.find((path) => !["json", "text", "markdown", "yaml"].includes(codeLanguage(path))) ??
    paths[0] ??
    ""
  );
};

/** A project over the whole screen: its files, the code, and what the line you're on does. */
export function ProjectRoom({
  project,
  desk,
  onChange,
  onClose,
}: {
  project: Project;
  desk: CollegeDesk;
  onChange: (next: Project) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [files, setFiles] = useState(project.files);
  const [file, setFile] = useState(() => firstFile(project.files));
  const [line, setLine] = useState(1);
  const [reveal, setReveal] = useState<{ line: number; at: number } | undefined>();
  const [playing, setPlaying] = useState(false);
  const [voice, setVoice] = useState(false);
  const [side, setSide] = useState<"files" | "code" | "explain">("code");
  const [typed, setTyped] = useState("");
  const [ran, setRan] = useState<Ran | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [watch, setWatch] = useState(false);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      stopSpeaking();
      element?.close();
    };
  }, []);

  const code = files[file] ?? "";
  const language = codeLanguage(file);
  const runs = RUNS[language];
  const lines = useMemo(() => code.split("\n"), [code]);
  const outline = useMemo(() => outlineOf(code, language), [code, language]);
  const tree = useMemo(() => treeOf(Object.keys(files)), [files]);
  const says = useMemo(() => explainLine(lines[line - 1] ?? "", language), [lines, line, language]);
  const inside = [...outline].reverse().find((entry) => entry.line <= line);
  const uses = useMemo(() => [...librariesOf({ [file]: code })].slice(0, 8), [file, code]);

  /** The next line with something on it, or null at the end. */
  const nextLine = (from: number, step: 1 | -1) => {
    for (let at = from + step; at >= 1 && at <= lines.length; at += step)
      if ((lines[at - 1] ?? "").trim()) return at;
    return null;
  };
  const go = (to: number) => {
    setLine(to);
    setReveal({ line: to, at: Date.now() });
  };
  const move = (step: 1 | -1) => {
    const to = nextLine(line, step);
    if (to) go(to);
    else setPlaying(false);
  };
  const onward = useRef(move);
  useEffect(() => {
    onward.current = move;
  });
  // Reading through: each line is said aloud, or stays long enough to be read.
  useEffect(() => {
    if (!playing) return;
    const words = (says ?? "").split(/\s+/).length;
    if (voice && canSpeak() && says) {
      let live = true;
      speak(says, "en-IN", () => live && window.setTimeout(() => live && onward.current(1), 350));
      return () => {
        live = false;
        stopSpeaking();
      };
    }
    const timer = window.setTimeout(() => onward.current(1), 1400 + words * 260);
    return () => window.clearTimeout(timer);
  }, [playing, line, says, voice]);

  const pick = (path: string) => {
    setFile(path);
    setLine(1);
    setPlaying(false);
    setRan(null);
    setTrouble(null);
    setWatch(false);
    setSide("code");
  };
  const merge = (changed: Record<string, string>) => {
    const next = { ...files, ...changed };
    setFiles(next);
    onChange({ ...project, files: next, at: new Date().toISOString() });
  };
  const change = (value: string) => merge({ [file]: value });
  const run = async () => {
    if (!runs) return;
    setBusy(true);
    setTrouble(null);
    try {
      setRan(await runProgram(runs, around(files, file, runs), `${typed}\n`));
    } catch (error) {
      setTrouble(error instanceof Error ? error.message : "It didn't run.");
    } finally {
      setBusy(false);
    }
  };
  const download = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(makeZip(files));
    link.download = `${project.name.replace(/[^\w.-]+/g, "-")}.zip`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  };

  return (
    <dialog
      ref={dialog}
      aria-label={`Project: ${project.name}`}
      onCancel={(event) => event.preventDefault()}
      className="m-0 h-dvh max-h-none w-screen max-w-none min-w-0 flex-col bg-canvas p-0 text-ink open:flex"
    >
      <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-3 py-2.5 sm:px-5">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 shrink-0 items-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink"
        >
          Leave
        </button>
        <h1 className="min-w-0 flex-1 basis-32 truncate text-[1rem] font-semibold">
          {project.name}
        </h1>
        <div className="order-last grid w-full grid-cols-3 gap-1 rounded-lg bg-surface p-1 lg:hidden">
          {(
            [
              ["files", "Files"],
              ["code", "Code"],
              ["explain", "Explained"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={side === id}
              onClick={() => setSide(id)}
              className="h-8 rounded-md text-[0.8125rem] font-medium text-muted aria-pressed:bg-canvas aria-pressed:text-ink aria-pressed:shadow-sm"
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className={`${quietButton} max-sm:hidden`} onClick={download}>
          Take the zip
        </button>
        <button
          type="button"
          className={primaryButton}
          onClick={() => desk.onOpen(`viva_${project.id}`)}
        >
          Viva on this
        </button>
      </header>
      <main className="grid min-h-0 min-w-0 flex-1 lg:grid-cols-[13.5rem_minmax(0,1fr)_22rem]">
        <nav
          aria-label="Files"
          className={`min-h-0 min-w-0 overflow-y-auto border-line bg-surface/60 p-2 lg:block lg:border-r ${side === "files" ? "" : "max-lg:hidden"}`}
        >
          <Tree folder={tree} open={file} onPick={pick} depth={0} />
        </nav>
        <section
          aria-label="Code"
          className={`flex min-h-0 min-w-0 flex-col ${side === "code" ? "" : "max-lg:hidden"}`}
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2 border-b border-line px-3 py-2">
            <p className="min-w-0 flex-1 basis-24 truncate font-mono text-[0.8125rem]">{file}</p>
            {language === "html" && (
              <button
                type="button"
                className={watch ? quietButton : primaryButton}
                onClick={() => setWatch(!watch)}
              >
                {watch ? "Back to the code" : "Show the page"}
              </button>
            )}
            {runs && (
              <>
                <button
                  type="button"
                  className={quietButton}
                  aria-pressed={watch}
                  onClick={() => setWatch(!watch)}
                >
                  {watch ? "Back to the code" : "Simulate"}
                </button>
                <button
                  type="button"
                  className={primaryButton}
                  disabled={busy}
                  onClick={() => void run()}
                >
                  {busy ? "Running…" : "Run this file"}
                </button>
              </>
            )}
          </div>
          {watch && language === "html" ? (
            <Suspense fallback={<p className="p-4 text-muted">Opening the page…</p>}>
              <PageDesk files={files} file={file} source={desk.source} onFiles={merge} />
            </Suspense>
          ) : watch && runs ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <Suspense fallback={<p className="text-muted">Getting it ready…</p>}>
                <Simulation
                  codes={[{ language: runs, code, ...(typed ? { typed: `${typed}\n` } : {}) }]}
                  title={`${file}, line by line`}
                />
              </Suspense>
            </div>
          ) : (
            <div className="flex min-h-[16rem] min-w-0 flex-1 flex-col lg:min-h-0">
              <CodeEditor
                key={file}
                file={file}
                value={code}
                onChange={change}
                readOnly={false}
                fontSize={14}
                marks={[{ file, lines: [line], tone: "focus" }]}
                onCursor={(at) => {
                  if (!playing) setLine(at);
                }}
                onRun={() => void run()}
                reveal={reveal}
              />
            </div>
          )}
          {(ran || trouble) && !watch && (
            <div className="max-h-[40%] min-w-0 shrink-0 overflow-y-auto border-t border-line bg-surface/50 p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.8125rem] font-semibold">
                  {trouble || ran?.problem ? "It stopped" : "It printed"}
                </p>
                <button
                  type="button"
                  className="text-[0.8125rem] text-muted hover:text-ink"
                  onClick={() => {
                    setRan(null);
                    setTrouble(null);
                  }}
                >
                  Close
                </button>
              </div>
              {ran?.out && (
                <pre className="mt-1.5 font-mono text-[0.8125rem] whitespace-pre-wrap">
                  {ran.out}
                </pre>
              )}
              {(trouble ?? ran?.problem) && (
                <p className="mt-1.5 text-[0.9375rem] text-pretty">{trouble ?? ran?.problem}</p>
              )}
              {ran && !ran.out && !ran.problem && (
                <p className="mt-1.5 text-[0.9375rem] text-muted">
                  Nothing. This file may only hold parts that others use.
                </p>
              )}
              <label className="mt-3 block text-[0.8125rem] font-semibold">
                What's typed at it
                <input
                  value={typed}
                  onChange={(event) => setTyped(event.currentTarget.value)}
                  className="mt-1 block h-9 w-full rounded-lg border border-line-strong bg-canvas px-2.5 font-mono text-[0.8125rem] font-normal"
                />
              </label>
            </div>
          )}
        </section>
        <aside
          aria-label="Explained"
          className={`flex min-h-0 min-w-0 flex-col overflow-y-auto border-line p-4 lg:flex lg:border-l ${side === "explain" ? "" : "max-lg:hidden"}`}
        >
          <p className="text-[0.8125rem] text-muted">
            Line {line} of {lines.length}
            {inside ? `, in ${inside.name}` : ""}
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-[var(--code-bg)] px-3 py-2.5 font-mono text-[0.8125rem]">
            {(lines[line - 1] ?? "").trim() || " "}
          </pre>
          <p
            key={`${file}-${String(line)}`}
            aria-live="polite"
            className="studio-ask mt-3 min-h-[5.5rem] text-[1.0625rem] leading-relaxed text-pretty break-words"
          >
            {says ? <RichText text={says} /> : "An empty line, to keep parts apart."}
          </p>
          <div className="mt-4 grid grid-cols-[auto_1fr_auto] gap-2">
            <button
              type="button"
              aria-label="The line before"
              className={`${quietButton} px-3`}
              onClick={() => move(-1)}
            >
              ‹
            </button>
            <button type="button" className={primaryButton} onClick={() => setPlaying(!playing)}>
              {playing ? "Stop here" : "Go through it for me"}
            </button>
            <button
              type="button"
              aria-label="The next line"
              className={`${quietButton} px-3`}
              onClick={() => move(1)}
            >
              ›
            </button>
          </div>
          {canSpeak() && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.875rem]">
              <button
                type="button"
                className="font-medium underline underline-offset-4"
                onClick={() => says && speak(says, "en-IN", () => undefined)}
              >
                Say this line
              </button>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={voice}
                  onChange={(event) => setVoice(event.currentTarget.checked)}
                  className="size-4 accent-[var(--signal)]"
                />
                Aloud while going through
              </label>
            </div>
          )}
          <div className="mt-6 border-t border-line pt-5">
            <h2 className="font-semibold">This file</h2>
            <p className="mt-1 text-[0.875rem] text-pretty text-muted">
              {lines.length} lines of {LANGUAGE_NAME[language]}
              {uses.length ? `. It uses ${uses.join(", ")}` : ""}.
            </p>
            {outline.length > 0 && (
              <ul className="mt-3 grid gap-0.5">
                {outline.slice(0, 40).map((entry) => (
                  <li key={`${entry.name}-${String(entry.line)}`}>
                    <button
                      type="button"
                      onClick={() => go(entry.line)}
                      className={`flex w-full min-w-0 items-baseline justify-between gap-3 rounded-md px-2 py-1 text-left text-[0.875rem] hover:bg-surface ${inside === entry ? "bg-surface font-semibold" : ""}`}
                    >
                      <span className="min-w-0 truncate font-mono text-[0.8125rem]">
                        {entry.name}
                        {entry.kind === "function" ? "()" : ""}
                      </span>
                      <span className="shrink-0 text-[0.75rem] text-muted tabular-nums">
                        {entry.line}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </main>
    </dialog>
  );
}

function Tree({
  folder,
  open,
  onPick,
  depth,
}: {
  folder: Folder;
  open: string;
  onPick: (path: string) => void;
  depth: number;
}) {
  return (
    <ul className="grid min-w-0 gap-px">
      {folder.folders.map((inner) => (
        <li key={inner.path} className="min-w-0">
          <details open={depth < 2}>
            <summary
              className="cursor-pointer rounded-md py-1 text-[0.8125rem] font-medium hover:bg-surface-strong"
              style={{ paddingLeft: `${String(0.4 + depth * 0.7)}rem` }}
            >
              {inner.name}
            </summary>
            <Tree folder={inner} open={open} onPick={onPick} depth={depth + 1} />
          </details>
        </li>
      ))}
      {folder.files.map((path) => (
        <li key={path} className="min-w-0">
          <button
            type="button"
            aria-current={path === open ? "true" : undefined}
            onClick={() => onPick(path)}
            title={path}
            className="block w-full truncate rounded-md py-1 pr-2 text-left font-mono text-[0.8125rem] text-muted hover:text-ink aria-[current=true]:bg-surface-strong aria-[current=true]:text-ink"
            style={{ paddingLeft: `${String(0.4 + depth * 0.7)}rem` }}
          >
            {path.split("/").pop()}
          </button>
        </li>
      ))}
    </ul>
  );
}
