import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LearnError, type GitHubStatus, type LearnSource } from "./source";

function GitHubMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-5 shrink-0" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/**
 * GitHub, in the course map: connect it, choose the repository, and every test is saved there
 * as a commit of the student's own work.
 */
export function GitHubCard({ source }: { source: LearnSource }) {
  const [status, setStatus] = useState<GitHubStatus | null>(null);
  const [name, setName] = useState("witness-work");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(() => {
    source.github.status().then(setStatus, () => setStatus(null));
  }, [source]);
  useEffect(load, [load]);

  async function makeRepo(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      await source.github.chooseRepo(name);
      load();
    } catch (error) {
      setProblem(error instanceof LearnError ? error.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!status) return null;
  return (
    <section
      aria-labelledby="github-title"
      className="mx-2 mb-2 rounded-xl border border-line bg-surface p-3 text-[0.8125rem]"
    >
      <div className="flex items-center gap-2">
        <GitHubMark />
        <h2 id="github-title" className="text-[0.875rem] font-semibold text-ink">
          Your GitHub
        </h2>
      </div>
      {!status.available ? (
        <p className="mt-1.5 text-muted">
          With a Witness account, every test you take is saved to your own GitHub repository.
        </p>
      ) : !status.connected ? (
        <>
          <p className="mt-1.5 text-muted">
            Save every test to your own repository: real commits of work you did yourself, for
            recruiters to see.
          </p>
          <a
            href={source.github.connectUrl()}
            className="mt-2 inline-flex h-9 items-center rounded-lg bg-ink px-3 font-semibold text-canvas hover:bg-ink/85"
          >
            Connect GitHub
          </a>
        </>
      ) : !status.repo ? (
        <form onSubmit={(event) => void makeRepo(event)} className="mt-1.5 grid gap-2">
          <p className="text-muted">
            Connected as <span className="font-medium text-ink">{status.login}</span>. Choose the
            repository your tests go to: Witness makes it if it's new.
          </p>
          <label htmlFor="github-repo" className="font-medium text-ink">
            Repository name
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="github-repo"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={problem ? true : undefined}
              aria-describedby={problem ? "github-problem" : undefined}
              className="h-9 min-w-0 flex-1 basis-32 rounded-md border border-line-strong bg-canvas px-2 font-mono text-ink"
            />
            <button
              type="submit"
              disabled={busy}
              className="h-9 shrink-0 rounded-lg bg-ink px-3 font-semibold text-canvas hover:bg-ink/85 disabled:opacity-60"
            >
              {busy ? "Making…" : "Make my repository"}
            </button>
          </div>
          {problem && (
            <p id="github-problem" role="alert" className="text-signal">
              {problem}
            </p>
          )}
        </form>
      ) : (
        <>
          <p className="mt-1.5 text-muted">
            Tests are saved to{" "}
            <a
              href={status.repo.url}
              target="_blank"
              rel="noreferrer"
              className="font-medium break-all text-ink underline underline-offset-2"
            >
              {status.repo.fullName}
            </a>
            .
          </p>
          <button
            type="button"
            onClick={() => void source.github.disconnect().then(load, load)}
            className="mt-1 text-muted underline underline-offset-2 hover:text-ink"
          >
            Disconnect GitHub
          </button>
        </>
      )}
    </section>
  );
}
