import {
  CAMPUS_KEEPS,
  CAMPUS_LIMITS,
  CAMPUS_SHARES,
  readCampusCode,
  showCampusCode,
  type CampusInvite,
  type CampusMembership,
} from "@witness/shared";
import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { ViewHead } from "@/features/desk/parts";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { LearnError } from "@/features/workspace/call";
import type { CampusSource } from "./api";
import { Failure, Loading } from "./parts";
import { field, problemText } from "./shared";

/** A student's side: the code, whose batch it is, exactly what is shared, and then yes or no. */
export function JoinBatch({ source, code }: { source: CampusSource; code: string }) {
  const ids = useId();
  const [typed, setTyped] = useState(code);
  const [invite, setInvite] = useState<(CampusInvite & { code: string }) | null>(null);
  const [mine, setMine] = useState<CampusMembership[] | null>(null);
  const [roll, setRoll] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [joined, setJoined] = useState<string | null>(null);

  const fail = (reason: unknown) => {
    setBusy(false);
    if (reason instanceof LearnError && reason.kind === "signed-out") setError(reason);
    else setProblem(problemText(reason));
  };
  const look = useCallback(
    (text: string) => {
      const read = readCampusCode(text);
      if (!read)
        return setProblem("A code has eight letters and digits, like ABCD-EFGH. Check it again.");
      setProblem(null);
      setBusy(true);
      source.invite(read).then((found) => {
        setInvite({ ...found, code: read });
        setBusy(false);
      }, fail);
    },
    [source],
  );
  const load = useCallback(() => {
    source.memberships().then((list) => {
      setMine(list);
      // A link brings its code along, so the batch shows at once.
      if (code) look(code);
    }, setError);
  }, [source, code, look]);
  useEffect(load, [load]);

  const join = (event: FormEvent) => {
    event.preventDefault();
    if (!invite) return;
    if (!roll.trim()) return setProblem("Write your roll number, so your college knows it's you.");
    if (!agree) return setProblem("Tick the box first: you choose to share this.");
    setBusy(true);
    setProblem(null);
    source.join(invite.code, roll.trim()).then((list) => {
      setMine(list);
      setJoined(invite.name);
      setInvite(null);
      setTyped("");
      setBusy(false);
    }, fail);
  };
  const leave = (membership: CampusMembership) => {
    setBusy(true);
    source.leave(membership.id).then((list) => {
      setMine(list);
      setJoined(null);
      setBusy(false);
    }, fail);
  };

  if (error)
    return (
      <Failure
        error={error}
        onAgain={() => {
          setError(null);
          load();
        }}
      />
    );
  if (!mine) return <Loading />;
  return (
    <div className="mx-auto grid w-full max-w-[46rem] min-w-0 gap-8">
      <ViewHead
        title="Join a Placement Batch"
        lead="Your placement cell gave you a code. Joining lets them see how your preparation is going, so that they can help. You can leave at any time."
      />
      {joined && (
        <p
          role="status"
          className="rounded-xl border border-success/40 bg-success-soft px-4 py-3 text-[0.9375rem]"
        >
          You joined {joined}. Keep learning as you always do: nothing else changes.
        </p>
      )}
      {!invite ? (
        <form
          noValidate
          className="min-w-0 rounded-2xl border border-line bg-canvas p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            look(typed);
          }}
        >
          <label htmlFor={`${ids}-code`} className="text-[0.9375rem] font-medium">
            Batch code
          </label>
          <div className="mt-1.5 flex min-w-0 flex-wrap gap-2">
            <input
              id={`${ids}-code`}
              value={typed}
              maxLength={20}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="ABCD-EFGH"
              onChange={(event) => setTyped(event.currentTarget.value)}
              className={`${field} mt-0! h-10! max-w-64 flex-1 uppercase tabular-nums`}
            />
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy ? "Looking…" : "Find batch"}
            </button>
          </div>
          {source.local && (
            <p className="mt-3 text-[0.8125rem] text-muted">
              In this preview, try the code SAMPLE27.
            </p>
          )}
          {problem && (
            <p role="alert" className="mt-3 text-[0.875rem] text-signal">
              {problem}
            </p>
          )}
        </form>
      ) : (
        <form
          noValidate
          onSubmit={join}
          className="min-w-0 rounded-2xl border border-line bg-canvas p-5 sm:p-6"
        >
          <h2 className="text-[1.375rem] font-semibold break-words">{invite.name}</h2>
          <p className="mt-1 text-[0.9375rem] break-words text-muted">
            {invite.college}. Made by {invite.by}. Code {showCampusCode(invite.code)}.
          </p>
          <div className="mt-5 grid min-w-0 gap-6 sm:grid-cols-2">
            <Shared title="They will see" lines={CAMPUS_SHARES} seen />
            <Shared title="They never see" lines={CAMPUS_KEEPS} />
          </div>
          <label htmlFor={`${ids}-roll`} className="mt-6 block text-[0.9375rem] font-medium">
            Your roll number
          </label>
          <input
            id={`${ids}-roll`}
            value={roll}
            maxLength={CAMPUS_LIMITS.roll}
            autoComplete="off"
            onChange={(event) => setRoll(event.currentTarget.value)}
            className={`${field} max-w-72`}
          />
          <label className="mt-5 flex items-start gap-3 text-[0.9375rem]">
            <input
              type="checkbox"
              checked={agree}
              onChange={(event) => setAgree(event.currentTarget.checked)}
              className="mt-1 size-4 shrink-0 accent-[var(--signal)]"
            />
            <span>I know whose batch this is, and I agree that they see the first list.</span>
          </label>
          {problem && (
            <p role="alert" className="mt-3 text-[0.875rem] text-signal">
              {problem}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy ? "Joining…" : "Join batch"}
            </button>
            <button
              type="button"
              className={quietButton}
              onClick={() => {
                setInvite(null);
                setProblem(null);
              }}
            >
              Not now
            </button>
          </div>
        </form>
      )}
      {mine.length > 0 && (
        <section aria-labelledby={`${ids}-mine`} className="min-w-0">
          <h2 id={`${ids}-mine`} className="text-[1.125rem] font-semibold">
            Batches you're in
          </h2>
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-canvas">
            {mine.map((membership) => (
              <li
                key={membership.id}
                className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
              >
                <span className="min-w-0">
                  <span className="block font-medium break-words">{membership.batch}</span>
                  <span className="block text-[0.8125rem] break-words text-muted">
                    {membership.college}, as {membership.roll}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={busy}
                  className={quietButton}
                  aria-label={`Leave ${membership.batch}`}
                  onClick={() => leave(membership)}
                >
                  Leave
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[0.8125rem] text-muted">
            When you leave, they stop seeing anything about you at once.
          </p>
        </section>
      )}
    </div>
  );
}

function Shared({
  title,
  lines,
  seen = false,
}: {
  title: string;
  lines: readonly string[];
  seen?: boolean;
}) {
  return (
    <section className="min-w-0">
      <h3 className="text-[0.9375rem] font-semibold">{title}</h3>
      <ul className="mt-2 grid gap-2 text-[0.875rem]">
        {lines.map((line) => (
          <li key={line} className="flex min-w-0 gap-2.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className={`mt-0.5 size-4 shrink-0 ${seen ? "text-signal" : "text-success"}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {seen ? (
                <>
                  <path d="M1.500 8S4 3.500 8 3.500 14.500 8 14.500 8 12 12.500 8 12.500 1.500 8 1.500 8Z" />
                  <circle cx="8" cy="8" r="1.800" />
                </>
              ) : (
                <>
                  <rect x="3" y="7" width="10" height="6.500" rx="1.500" />
                  <path d="M5.500 7V5a2.500 2.500 0 0 1 5 0v2" />
                </>
              )}
            </svg>
            <span className="min-w-0">{line}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
