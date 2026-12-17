import type { Files } from "@witness/shared";
import { useMemo, useState, type ReactNode } from "react";
import { FileIcon } from "./CodeArea";

type Folder = { name: string; path: string; folders: Folder[]; files: string[] };

/** The repository's files as a tree: folders first, then files, each alphabetical. */
function treeOf(paths: string[]): Folder {
  const root: Folder = { name: "", path: "", folders: [], files: [] };
  for (const path of paths) {
    const parts = path.split("/");
    let folder = root;
    for (const part of parts.slice(0, -1)) {
      const at = folder.path ? `${folder.path}/${part}` : part;
      let next = folder.folders.find((entry) => entry.name === part);
      if (!next) {
        next = { name: part, path: at, folders: [], files: [] };
        folder.folders.push(next);
      }
      folder = next;
    }
    folder.files.push(path);
  }
  const sort = (folder: Folder) => {
    folder.folders.sort((a, b) => a.name.localeCompare(b.name));
    folder.files.sort((a, b) => a.localeCompare(b));
    folder.folders.forEach(sort);
  };
  sort(root);
  return root;
}

/**
 * A repo round's file explorer, like an editor's: every file in its folders. Files the student
 * changed are marked M; a click opens the file in the editor beside it.
 */
export function RepoTree({
  files,
  active,
  changed,
  onOpen,
}: {
  files: Files;
  active: string | null;
  /** Files that differ from the repository as it started. */
  changed: Set<string>;
  onOpen: (path: string) => void;
}) {
  const tree = useMemo(() => treeOf(Object.keys(files)), [files]);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const toggle = (path: string) =>
    setClosed((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  const renderFolder = (folder: Folder, depth: number): ReactNode => (
    <>
      {folder.folders.map((child) => {
        const open = !closed.has(child.path);
        return (
          <li key={child.path} role="treeitem" aria-expanded={open} aria-selected={false}>
            <button
              type="button"
              onClick={() => toggle(child.path)}
              className="flex w-full items-center gap-1.5 rounded py-1 pr-2 text-left text-[0.8125rem] text-ink/90 hover:bg-surface"
              style={{ paddingLeft: `${0.375 + depth * 0.75}rem` }}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                className={`size-3 shrink-0 text-muted transition-transform ${open ? "rotate-90" : ""}`}
                fill="currentColor"
              >
                <path d="M4 2.5 8 6l-4 3.5z" />
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="size-4 shrink-0 text-signal"
                fill="currentColor"
              >
                <path
                  d="M1.5 3.5A1 1 0 0 1 2.5 2.5h3.6l1.4 1.5h6a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z"
                  opacity=".85"
                />
              </svg>
              <span className="truncate font-mono">{child.name}</span>
            </button>
            {open && <ul role="group">{renderFolder(child, depth + 1)}</ul>}
          </li>
        );
      })}
      {folder.files.map((path) => {
        const name = path.slice(path.lastIndexOf("/") + 1);
        const isActive = path === active;
        return (
          <li key={path} role="treeitem" aria-selected={isActive}>
            <button
              type="button"
              onClick={() => onOpen(path)}
              title={path}
              className={`group flex w-full items-center gap-1.5 rounded py-1 pr-2 text-left text-[0.8125rem] transition-colors ${
                isActive
                  ? "bg-signal-soft text-ink shadow-[inset_2px_0_0_var(--signal)]"
                  : "text-ink/85 hover:bg-surface"
              }`}
              style={{ paddingLeft: `${1.125 + depth * 0.75}rem` }}
            >
              <FileIcon name={name} />
              <span className="min-w-0 flex-1 truncate font-mono">{name}</span>
              {changed.has(path) && (
                <span
                  className="font-mono text-[0.6875rem] font-semibold text-signal"
                  title="Changed"
                >
                  M<span className="sr-only">, changed</span>
                </span>
              )}
            </button>
          </li>
        );
      })}
    </>
  );

  return (
    <ul role="tree" aria-label="Files" className="grid gap-px">
      {renderFolder(tree, 0)}
    </ul>
  );
}
