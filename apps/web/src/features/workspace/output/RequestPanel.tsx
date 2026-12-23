import { ScrollPre } from "@/components/ui/ScrollPre";
import type { JsonValue } from "@witness/shared";
import { useId, useState } from "react";

type Reply = { status: number; headers: Record<string, string>; body: unknown };
type Sent = { method: string; url: string; reply: Reply | null; error: string | null };

/** A request ready to send: one the round's own tests use. */
export type RequestPreset = { method: string; url: string; body: JsonValue; why: string };

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

type Props = {
  /** Sends a request to the server the student wrote. */
  send: (
    method: string,
    url: string,
    body: JsonValue | null,
  ) => Promise<{ ok: boolean; value?: unknown; error?: string }>;
  /** Whether the server has been started by a run. */
  ready: boolean;
  presets?: readonly RequestPreset[];
};

/** A small version of Postman: send a request to your own server and read the reply. */
export function RequestPanel({ send, ready, presets = [] }: Props) {
  const id = useId();
  const [method, setMethod] = useState<(typeof METHODS)[number]>("GET");
  const [url, setUrl] = useState("/");
  const [body, setBody] = useState('{\n  "name": "Asha"\n}');
  const [sent, setSent] = useState<Sent[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const hasBody = method !== "GET" && method !== "DELETE";

  async function submit() {
    let parsed: JsonValue | null = null;
    if (hasBody && body.trim() !== "") {
      try {
        parsed = JSON.parse(body) as JsonValue;
      } catch {
        setProblem("The body isn't valid JSON. Use double quotes around names and text.");
        return;
      }
    }
    setProblem(null);
    setBusy(true);
    const path = url.startsWith("/") ? url : `/${url}`;
    const outcome = await send(method, path, parsed);
    setBusy(false);
    const value = outcome.value as Reply | undefined;
    setSent((list) =>
      [
        {
          method,
          url: path,
          reply: outcome.ok && value ? value : null,
          error: outcome.ok ? null : (outcome.error ?? "No answer"),
        },
        ...list,
      ].slice(0, 6),
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto p-3 text-[0.875rem]">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="grid gap-2"
      >
        {presets.length > 0 && (
          <div role="group" aria-label="Requests to try" className="flex min-w-0 flex-wrap gap-1.5">
            {presets.map((preset) => (
              <button
                key={`${preset.method}-${preset.url}-${preset.why}`}
                type="button"
                title={preset.why}
                onClick={() => {
                  setMethod(METHODS.find((name) => name === preset.method) ?? "GET");
                  setUrl(preset.url);
                  if (preset.body !== null) setBody(JSON.stringify(preset.body, null, 2));
                  setProblem(null);
                }}
                className="max-w-full truncate rounded-md border border-line px-2 py-1 text-[0.75rem] text-muted transition-colors [font-family:var(--font-code)] hover:border-ink hover:text-ink"
              >
                {preset.method} {preset.url}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`${id}-method`} className="sr-only">
            Method
          </label>
          <select
            id={`${id}-method`}
            value={method}
            onChange={(event) => setMethod(event.target.value as (typeof METHODS)[number])}
            className="h-9 rounded-md border border-line-strong bg-canvas px-2 font-mono text-[0.8125rem] text-ink"
          >
            {METHODS.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <label htmlFor={`${id}-url`} className="sr-only">
            Path
          </label>
          <input
            id={`${id}-url`}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="/users/1?sort=name"
            className="h-9 min-w-0 flex-1 basis-40 rounded-md border border-line-strong bg-canvas px-2.5 font-mono text-[0.8125rem] text-ink placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={busy || !ready}
            className="inline-flex h-9 items-center rounded-md bg-ink px-4 text-[0.8125rem] font-semibold text-canvas disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send"}
          </button>
        </div>
        {hasBody && (
          <div className="grid gap-1">
            <label htmlFor={`${id}-body`} className="text-[0.75rem] text-muted">
              Body (JSON)
            </label>
            <textarea
              id={`${id}-body`}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              spellCheck={false}
              rows={4}
              className="w-full resize-y rounded-md border border-line-strong bg-canvas p-2 font-mono text-[0.8125rem] text-ink"
            />
          </div>
        )}
        {problem && (
          <p role="alert" className="text-[0.8125rem] text-signal">
            {problem}
          </p>
        )}
        {!ready && (
          <p className="text-[0.8125rem] text-muted">
            Start your server first, then send it a request.
          </p>
        )}
      </form>
      {sent.length === 0 ? (
        <p className="text-muted">
          {presets.length > 0 ? (
            "Choose a request above, or write your own. Its reply shows here."
          ) : (
            <>
              Replies appear here. Try <span className="font-mono">GET /</span> first.
            </>
          )}
        </p>
      ) : (
        <ul className="grid gap-2" aria-live="polite">
          {sent.map((item, index) => (
            <li
              key={`${index}-${item.method}-${item.url}`}
              className="rounded-lg border border-line p-2.5"
            >
              <p className="flex flex-wrap items-center gap-2 font-mono text-[0.8125rem]">
                <span className="font-semibold">{item.method}</span>
                <span className="min-w-0 break-all">{item.url}</span>
                {item.reply && <Status code={item.reply.status} />}
              </p>
              {item.error && <p className="mt-1.5 break-words text-signal">{item.error}</p>}
              {item.reply && (
                <ScrollPre
                  label="The body of the answer"
                  className="mt-1.5 max-h-48 overflow-auto rounded-md bg-surface p-2 font-mono text-[0.75rem] break-words whitespace-pre-wrap"
                >
                  {typeof item.reply.body === "string"
                    ? item.reply.body
                    : JSON.stringify(item.reply.body, null, 2)}
                </ScrollPre>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Status({ code }: { code: number }) {
  const tone =
    code >= 200 && code < 300
      ? "bg-success-soft text-success"
      : code >= 400
        ? "bg-signal-soft text-signal"
        : "bg-surface text-ink";
  return (
    <span className={`rounded-full px-2 text-[0.75rem] font-semibold ${tone}`}>
      <span className="sr-only">Status </span>
      {code}
    </span>
  );
}
