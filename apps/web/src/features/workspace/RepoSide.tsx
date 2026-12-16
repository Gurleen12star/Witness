import type { Files } from "@witness/shared";
import { useId, useMemo, useState, type ReactNode } from "react";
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
 * A repo round's side panel, like an editor's: the repository's explorer (every file, in its
 * folders) and the ticket. The explorer opens files in the editor beside it.
 */
export function RepoSide({
  repo,
  files,
  active,
  changed,
  onOpen,
  ticket,
}: {
  /** The repository's name, as a clone would call it. */
  repo: string;
  files: Files;
  active: string | null;
  /** Files that differ from the repository as it started. */
  changed: Set<string>;
  onOpen: (path: string) => void;
  ticket: ReactNode;
}) {
  const ids = useId();
  const [tab, setTab] = useState<"explorer" | "ticket">("explorer");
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
              className="flex w-full items-center gap-1.5 rounded py-1 pr-2 text-left text-[0.8125rem] text-ink/90 hover:bg-surface-strong"
              style={{ paddingLeft: `${0.5 + depth * 0.875}rem` }}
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
                  : "text-ink/85 hover:bg-surface-strong"
              }`}
              style={{ paddingLeft: `${1.25 + depth * 0.875}rem` }}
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
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 border-b border-line bg-canvas/95 backdrop-blur">
        <div className="flex items-center gap-2 px-3 pt-3 pb-2">
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4 shrink-0 text-muted"
            fill="currentColor"
          >
            <path d="M2 2.75A1.75 1.75 0 0 1 3.75 1h8.5c.41 0 .75.34.75.75v10.5a.75.75 0 0 1-.75.75H4.5a.5.5 0 0 0 0 1h7.75a.75.75 0 0 1 0 1.5H4.5A2 2 0 0 1 2.5 13.5zM4.5 11.5h7V2.5H3.75a.25.25 0 0 0-.25.25v8.84c.32-.06.66-.09 1-.09z" />
          </svg>
          <span className="min-w-0 flex-1 truncate font-mono text-[0.8125rem] font-semibold">
            {repo}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 font-mono text-[0.6875rem] text-muted">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="currentColor">
              <path d="M5 3.25a1.75 1.75 0 1 1-2.5 1.58v6.34a1.75 1.75 0 1 1-1 0V4.83A1.75 1.75 0 0 1 5 3.25zm6.5 0a1.75 1.75 0 0 1-1 1.58V6a2.5 2.5 0 0 1-2.5 2.5H5.5v2.67a1.75 1.75 0 1 1-1 0V8a1 1 0 0 1 1-1H8a1 1 0 0 0 1-1V4.83a1.75 1.75 0 1 1 2.5-1.58z" />
            </svg>
            ticket
          </span>
        </div>
        <div role="tablist" aria-label="Repository" className="flex gap-1 px-2">
          {(["explorer", "ticket"] as const).map((entry) => (
            <button
              key={entry}
              id={`${ids}-${entry}`}
              type="button"
              role="tab"
              aria-selected={tab === entry}
              aria-controls={`${ids}-panel`}
              onClick={() => setTab(entry)}
              className="relative px-3 py-2 text-[0.8125rem] font-semibold text-muted transition-colors hover:text-ink aria-selected:text-ink aria-selected:after:absolute aria-selected:after:inset-x-2 aria-selected:after:bottom-0 aria-selected:after:h-0.5 aria-selected:after:rounded-full aria-selected:after:bg-signal"
            >
              {entry === "explorer" ? `Explorer · ${Object.keys(files).length}` : "Ticket"}
            </button>
          ))}
        </div>
      </div>
      <div id={`${ids}-panel`} role="tabpanel" aria-labelledby={`${ids}-${tab}`} className="flex-1">
        {tab === "explorer" ? (
          <div className="p-2">
            <ul role="tree" aria-label="Files">
              {renderFolder(tree, 0)}
            </ul>
            <p className="mt-4 px-2 text-[0.75rem] text-muted">
              Read README.md first. Click a file to open it; files you change are marked M. Add new
              files with the + beside the editor&apos;s tabs.
            </p>
          </div>
        ) : (
          ticket
        )}
      </div>
    </div>
  );
}
