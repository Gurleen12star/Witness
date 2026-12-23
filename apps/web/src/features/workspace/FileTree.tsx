import type { FilePath, Files } from "@witness/shared";
import { useMemo, useState } from "react";
import { FileIcon } from "./FileIcon";

type Branch = { name: string; path: string; files: FilePath[]; folders: Branch[] };

/** Files as folders within folders, folders first, each level in order. */
export function branches(paths: readonly FilePath[]): Branch {
  const root: Branch = { name: "", path: "", files: [], folders: [] };
  for (const path of [...paths].sort((a, b) => a.localeCompare(b))) {
    const parts = path.split("/");
    let at = root;
    for (const part of parts.slice(0, -1)) {
      const inner = at.path ? `${at.path}/${part}` : part;
      let next = at.folders.find((folder) => folder.path === inner);
      if (!next) {
        next = { name: part, path: inner, files: [], folders: [] };
        at.folders.push(next);
      }
      at = next;
    }
    at.files.push(path);
  }
  return root;
}

/** A project's files beside its editor: folders open and close, and a changed file has a dot. */
export function FileTree({
  files,
  given,
  active,
  onOpen,
}: {
  files: Files;
  /** The files as they were handed over, to mark what's changed since. */
  given?: Files | undefined;
  active: FilePath | null;
  onOpen: (path: FilePath) => void;
}) {
  const paths = Object.keys(files);
  const key = paths.join("|");
  // Only the names matter here: typing in a file doesn't rebuild the tree.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const root = useMemo(() => branches(paths), [key]);
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const toggle = (path: string) =>
    setClosed((now) => {
      const next = new Set(now);
      if (!next.delete(path)) next.add(path);
      return next;
    });
  const level = (branch: Branch, depth: number) => (
    <ul className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-px">
      {branch.folders.map((folder) => {
        const open = !closed.has(folder.path);
        return (
          <li key={folder.path} className="min-w-0">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => toggle(folder.path)}
              style={{ paddingLeft: 6 + depth * 12 }}
              className="flex h-7 w-full min-w-0 items-center gap-1.5 rounded-md pr-2 text-left text-[0.8125rem] text-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className={`size-3 shrink-0 transition-transform duration-150 ${open ? "rotate-90" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 4 4 4-4 4" />
              </svg>
              <span className="truncate">{folder.name}</span>
            </button>
            {open && level(folder, depth + 1)}
          </li>
        );
      })}
      {branch.files.map((path) => {
        const changed = given !== undefined && given[path] !== files[path];
        return (
          <li key={path} className="min-w-0">
            <button
              type="button"
              title={path}
              aria-current={path === active ? "true" : undefined}
              onClick={() => onOpen(path)}
              style={{ paddingLeft: 6 + depth * 12 }}
              className={`flex h-7 w-full min-w-0 items-center gap-1.5 rounded-md pr-2 text-left text-[0.8125rem] transition-colors ${
                path === active
                  ? "bg-canvas font-medium text-ink shadow-sm"
                  : "text-muted hover:bg-canvas hover:text-ink"
              }`}
            >
              <FileIcon name={path} />
              <span className="min-w-0 flex-1 truncate">{path.split("/").at(-1)}</span>
              {changed && (
                <span className="size-1.5 shrink-0 rounded-full bg-signal">
                  <span className="sr-only">Changed</span>
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
  return (
    <nav aria-label="Project files" className="min-h-0 flex-1 overflow-y-auto p-1.5">
      {level(root, 0)}
    </nav>
  );
}
