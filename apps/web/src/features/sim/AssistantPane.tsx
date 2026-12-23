import { ScrollPre } from "@/components/ui/ScrollPre";
import {
  askAssistant,
  diffHunks,
  diffLines,
  placeChange,
  type FilePath,
  type SimRound,
} from "@witness/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LearnSource } from "../workspace/source";
import { RichText } from "../workspace/blocks/RichText";
import { pickChange } from "./assistant";
import { freshId, type ChatEntry, type Session, type Update } from "./session";

type Mode = "ask" | "plan" | "agent";
const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "ask", label: "Ask", hint: "Ask about a file, a function or a failing test…" },
  { id: "plan", label: "Plan", hint: "Say what you want to build, and what matters most…" },
  { id: "agent", label: "Agent", hint: "Ask for one change, and say what must not change…" },
];

/**
 * The AI assistant beside the code. Ask explains, Plan lays out steps, Agent proposes one change
 * at a time as a before and after, which the student keeps or rejects. Some of its changes are
 * wrong on purpose: spotting them is part of the round.
 */
export function AssistantPane({
  round,
  session,
  update,
  source,
  onOpen,
}: {
  round: SimRound;
  session: Session;
  update: Update;
  source: LearnSource;
  onOpen: (file: string) => void;
}) {
  const [mode, setMode] = useState<Mode>("ask");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [session.chat.length, busy]);
  const over = Boolean(session.finished);

  const say = (entry: ChatEntry) => update((s) => ({ chat: [...s.chat, entry].slice(-120) }));

  const send = async () => {
    const request = text.trim();
    if (!request || busy || over) return;
    setText("");
    const firstPlan = mode === "plan" && !session.decisions.length;
    update(
      (s) => ({
        chat: [...s.chat, { id: freshId(), from: "you", text: request }],
        prompts: [...s.prompts, request].slice(-80),
        plannedFirst: s.plannedFirst || firstPlan,
      }),
      { kind: "prompt", text: `${MODES.find((m) => m.id === mode)?.label}: “${request}”` },
    );
    setBusy(true);
    await new Promise((resolve) => window.setTimeout(resolve, 520));
    if (!live.current) return;
    if (mode === "plan") {
      say({ id: freshId(), from: "plan", steps: round.assistant.plan });
    } else if (mode === "agent") {
      const decided = new Set(session.decisions.map((entry) => entry.id));
      const waiting = session.chat.some(
        (entry) => entry.from === "change" && entry.state === "open",
      );
      const change = waiting ? undefined : pickChange(request, round.assistant.changes, decided);
      if (waiting)
        say({
          id: freshId(),
          from: "ai",
          text: "You have a change waiting above. Keep it or reject it first, then I'll make the next one.",
        });
      else if (change) {
        say({ id: freshId(), from: "change", change, state: "open" });
        onOpen(change.file);
      } else
        say({
          id: freshId(),
          from: "ai",
          text: "I've no more changes to suggest. Run the tests, read what fails, and finish it by hand. That part is yours.",
        });
    } else {
      const scripted = askAssistant(request, round.assistant);
      const known = !scripted.startsWith("I can explain any file here");
      let answer = scripted;
      // A question the round didn't foresee goes to Witty, when there's a server to ask.
      if (!known && !source.local) {
        try {
          const file = (round.write[0] ?? "main.py") as FilePath;
          const reply = await source.coach.ask({
            refId: round.id,
            question: request,
            files: session.files,
            activeFile: file,
            cursorLine: 1,
            run: null,
          });
          answer = reply.text;
        } catch {
          answer = scripted;
        }
      }
      if (!live.current) return;
      say({ id: freshId(), from: "ai", text: answer });
    }
    setBusy(false);
  };

  const decide = (entry: Extract<ChatEntry, { from: "change" }>, keep: boolean) => {
    const { change } = entry;
    const path = change.file as FilePath;
    const placed = keep ? placeChange(session.files[path] ?? "", change) : null;
    update(
      (s) => ({
        ...(placed ? { files: { ...s.files, [path]: placed.after }, untested: true } : {}),
        chat: s.chat.map((item) =>
          item.id === entry.id && item.from === "change"
            ? { ...item, state: keep ? ("kept" as const) : ("rejected" as const) }
            : item,
        ),
        decisions: [
          ...s.decisions.filter((item) => item.id !== change.id),
          { id: change.id, kept: keep, flawed: Boolean(change.flaw) },
        ],
      }),
      {
        kind: keep ? "keep" : "reject",
        text: `${keep ? "Kept" : "Rejected"} “${change.title}”`,
        ...(placed ? { files: { [path]: placed.after } } : {}),
      },
    );
    if (keep) onOpen(change.file);
  };

  const current = MODES.find((entry) => entry.id === mode) ?? MODES[0];
  return (
    <section aria-label="AI assistant" className="flex h-full min-h-0 min-w-0 flex-col bg-canvas">
      <header className="flex h-10 shrink-0 items-center gap-2 border-b border-line px-3">
        <span aria-hidden="true" className="sim-spark size-2 rounded-full bg-signal" />
        <h2 className="text-[0.875rem] font-semibold">Assistant</h2>
      </header>
      <div
        ref={log}
        role="log"
        aria-live="polite"
        className="grid min-h-0 flex-1 auto-rows-max content-start gap-3 overflow-y-auto p-3 text-[0.875rem] leading-relaxed"
      >
        {session.chat.length === 0 && (
          <div className="rounded-xl bg-surface p-3.5">
            <p className="font-semibold">I can read this whole project.</p>
            <p className="mt-1 text-muted">
              Start with a plan, then ask for one change at a time. I&apos;m sometimes wrong, so
              read every line before you keep it.
            </p>
          </div>
        )}
        {session.chat.map((entry) =>
          entry.from === "change" ? (
            <ChangeCard
              key={entry.id}
              entry={entry}
              file={session.files[entry.change.file as FilePath] ?? ""}
              onDecide={(keep) => decide(entry, keep)}
              onOpen={() => onOpen(entry.change.file)}
              over={over}
            />
          ) : entry.from === "plan" ? (
            <div key={entry.id} className="sim-say rounded-xl border border-line p-3.5">
              <p className="font-semibold">A plan to agree on first</p>
              <ol className="mt-2 grid gap-1.5">
                {entry.steps.map((step, i) => (
                  <li key={step} className="grid min-w-0 grid-cols-[1.25rem_minmax(0,1fr)] gap-1.5">
                    <span className="text-muted tabular-nums">{i + 1}.</span>
                    <span className="min-w-0 break-words">
                      <RichText text={step} />
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-2.5 text-muted">
                Disagree with a step? Say so before I write anything.
              </p>
            </div>
          ) : (
            <p
              key={entry.id}
              className={`sim-say max-w-[94%] min-w-0 rounded-xl px-3 py-2.5 break-words whitespace-pre-line ${
                entry.from === "you" ? "justify-self-end bg-ink text-canvas" : "bg-surface"
              }`}
            >
              <span className="sr-only">{entry.from === "you" ? "You: " : "Assistant: "}</span>
              {entry.from === "you" ? entry.text : <RichText text={entry.text} />}
            </p>
          ),
        )}
        {busy && (
          <p className="justify-self-start rounded-xl bg-surface px-3 py-3">
            <span className="sim-dots" aria-label="The assistant is working">
              <i />
              <i />
              <i />
            </span>
          </p>
        )}
      </div>
      <form
        className="shrink-0 border-t border-line p-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <div className="rounded-xl border border-line-strong bg-canvas focus-within:border-ink">
          <label>
            <span className="sr-only">Message to the assistant</span>
            <textarea
              value={text}
              rows={3}
              maxLength={1200}
              disabled={over}
              placeholder={current?.hint}
              onChange={(event) => setText(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
              className="block w-full resize-none bg-transparent px-3 pt-2.5 text-[0.875rem] leading-snug outline-none placeholder:text-muted"
            />
          </label>
          <div className="flex items-center justify-between gap-2 p-1.5">
            <div
              role="group"
              aria-label="What it may do"
              className="flex rounded-lg bg-surface p-0.5"
            >
              {MODES.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={mode === entry.id}
                  onClick={() => setMode(entry.id)}
                  className="h-7 rounded-md px-2.5 text-[0.8125rem] font-medium text-muted hover:text-ink aria-pressed:bg-canvas aria-pressed:text-ink aria-pressed:shadow-sm"
                >
                  {entry.label}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={!text.trim() || busy || over}
              aria-label="Send"
              className="grid size-8 place-items-center rounded-lg bg-ink text-canvas transition-opacity disabled:opacity-40"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 16V4M5 9l5-5 5 5" />
              </svg>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}

function ChangeCard({
  entry,
  file,
  onDecide,
  onOpen,
  over,
}: {
  entry: Extract<ChatEntry, { from: "change" }>;
  file: string;
  onDecide: (keep: boolean) => void;
  onOpen: () => void;
  over: boolean;
}) {
  const { change, state } = entry;
  // An open change is shown against the file as it is now; a decided one shows its own lines.
  const lines = useMemo(() => {
    if (state !== "open")
      return change.code
        .replace(/^\n/, "")
        .trimEnd()
        .split("\n")
        .map((text) => ({ kind: "add" as const, text }));
    return diffHunks(diffLines(file, placeChange(file, change).after), 2);
  }, [change, file, state]);
  const added = lines.filter((line) => line?.kind === "add").length;
  const removed = lines.filter((line) => line?.kind === "remove").length;
  return (
    <div className="sim-say min-w-0 overflow-hidden rounded-xl border border-line-strong">
      <div className="flex min-w-0 items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
        <button
          type="button"
          onClick={onOpen}
          className="min-w-0 truncate text-[0.8125rem] font-semibold underline-offset-4 [font-family:var(--font-code)] hover:underline"
        >
          {change.file}
        </button>
        <span className="shrink-0 text-[0.75rem] tabular-nums">
          <span className="text-success">+{added}</span>{" "}
          <span className="text-signal">−{removed}</span>
        </span>
      </div>
      <p className="px-3 py-2.5">
        <span className="font-semibold">{change.title}.</span> <RichText text={change.note} />
      </p>
      <ScrollPre
        label={`Changes to ${change.file}`}
        className="sim-diff max-h-80 overflow-auto border-y border-line text-[0.8125rem] leading-[1.6] [font-family:var(--font-code)]"
      >
        {lines.map((line, i) =>
          line ? (
            <span key={i} data-kind={line.kind} className="block min-w-max px-3">
              <span aria-hidden="true" className="inline-block w-4 select-none">
                {line.kind === "add" ? "+" : line.kind === "remove" ? "−" : " "}
              </span>
              {line.text || " "}
            </span>
          ) : (
            <span key={i} aria-hidden="true" className="block px-3 text-muted">
              …
            </span>
          ),
        )}
      </ScrollPre>
      {state === "open" ? (
        <div className="flex gap-2 p-2.5">
          <button
            type="button"
            disabled={over}
            onClick={() => onDecide(true)}
            className="h-9 flex-1 rounded-lg bg-ink text-[0.875rem] font-semibold text-canvas transition-colors hover:bg-ink/85 disabled:opacity-50"
          >
            Keep
          </button>
          <button
            type="button"
            disabled={over}
            onClick={() => onDecide(false)}
            className="h-9 flex-1 rounded-lg border border-line-strong text-[0.875rem] font-semibold transition-colors hover:border-ink disabled:opacity-50"
          >
            Reject
          </button>
        </div>
      ) : (
        <p className="px-3 py-2.5 text-[0.8125rem] font-medium text-muted">
          {state === "kept" ? "You kept this. Run the tests." : "You rejected this."}
        </p>
      )}
    </div>
  );
}
