/**
 * The runtime put at the top of every page the runner shows. It runs inside the sandboxed frame,
 * apart from Witness: it records each step of the student's code (line, variables, what's
 * printed, and the page when it changes), passes console output and errors up, stops code that
 * runs too long, and answers the checks' function calls.
 *
 * It's written as a function so it's type-checked, then sent as its own source text; it must not
 * use anything from outside itself.
 */
function witnessRuntime(limits: { steps: number; ticks: number; ms: number }) {
  type Vars = (() => Record<string, () => unknown>) | null;
  type Step = { f: string; l: number; v: Record<string, string>; o: number; d?: string };

  const post = (message: Record<string, unknown>) => {
    try {
      parent.postMessage({ source: "witness-run", ...message }, "*");
    } catch {
      parent.postMessage({ source: "witness-run", type: message.type, error: "unsendable" }, "*");
    }
  };

  /** A value as the console would show it, kept short. */
  const show = (value: unknown, depth = 0): string => {
    if (typeof value === "string") return depth === 0 ? value : JSON.stringify(value);
    if (value === undefined) return "undefined";
    if (
      value === null ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      typeof value === "bigint"
    )
      return String(value);
    if (typeof value === "function") return `ƒ ${value.name || "anonymous"}()`;
    if (typeof value === "symbol") return value.toString();
    if (value instanceof Error) return `${value.name}: ${value.message}`;
    if (typeof Element !== "undefined" && value instanceof Element)
      return `<${value.tagName.toLowerCase()}>`;
    if (depth > 2) return Array.isArray(value) ? "[…]" : "{…}";
    if (Array.isArray(value))
      return `[${value
        .slice(0, 20)
        .map((item) => show(item, depth + 1))
        .join(", ")}${value.length > 20 ? ", …" : ""}]`;
    try {
      const entries = Object.entries(value as Record<string, unknown>).slice(0, 20);
      return `{${entries.map(([key, item]) => `${key}: ${show(item, depth + 1)}`).join(", ")}}`;
    } catch {
      return "{…}";
    }
  };

  /** A value that survives being sent: plain data as is, anything else as text. */
  const plain = (value: unknown, depth = 0): unknown => {
    if (
      value === null ||
      value === undefined ||
      ["string", "number", "boolean"].includes(typeof value)
    )
      return value;
    if (depth > 6) return show(value);
    if (Array.isArray(value)) return value.slice(0, 1000).map((item) => plain(item, depth + 1));
    if (typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
      const out: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value as Record<string, unknown>).slice(0, 200))
        out[key] = plain(item, depth + 1);
      return out;
    }
    return show(value);
  };

  const steps: Step[] = [];
  let printed = 0;
  let ticks = 0;
  let started = performance.now();
  let dirty = true;
  let finished = false;
  let pending: Step[] = [];
  let last: { f: string; l: number } | null = null;

  class Stopped extends Error {}

  const tick = () => {
    ticks += 1;
    if (ticks > limits.ticks || (ticks % 1000 === 0 && performance.now() - started > limits.ms)) {
      throw new Stopped(
        "Your code ran for too long, so it was stopped. Is there a loop that never ends?",
      );
    }
  };

  const flush = () => {
    if (pending.length === 0) return;
    post({ type: "steps", steps: pending });
    pending = [];
  };

  const runtime = {
    fns: {} as Record<string, unknown>,
    s(file: string, line: number, vars: Vars) {
      tick();
      last = { f: file, l: line };
      if (steps.length >= limits.steps) return;
      const values: Record<string, string> = {};
      if (vars) {
        for (const [name, read] of Object.entries(vars())) {
          try {
            const value = read();
            if (typeof value !== "function") values[name] = show(value, 1).slice(0, 200);
          } catch {
            // Declared further down: not there yet.
          }
        }
      }
      const step: Step = { f: file, l: line, v: values, o: printed };
      if (dirty && document.body) {
        dirty = false;
        step.d = document.body.innerHTML.slice(0, 20_000);
      }
      steps.push(step);
      if (finished) {
        pending.push(step);
        if (pending.length === 1) setTimeout(flush, 50);
      }
    },
    g() {
      tick();
    },
    expose(fns: Record<string, unknown>) {
      runtime.fns = fns;
    },
  };
  (window as unknown as { __w: typeof runtime }).__w = runtime;

  new MutationObserver(() => {
    dirty = true;
  }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });

  const consoleLevels = ["log", "info", "warn", "error", "debug"] as const;
  for (const level of consoleLevels) {
    const original = console[level].bind(console);
    console[level] = (...values: unknown[]) => {
      printed += 1;
      post({
        type: "log",
        level,
        text: values
          .map((value) => show(value))
          .join(" ")
          .slice(0, 5000),
        at: last,
      });
      original(...values);
    };
  }
  // Pop-ups are off in the sandbox; say what would have appeared instead of failing silently.
  window.alert = (message?: unknown) => {
    console.info(`alert: ${show(message)}`);
  };
  window.confirm = (message?: string) => {
    console.info(`confirm: ${message ?? ""} (answered OK)`);
    return true;
  };
  window.prompt = (message?: string) => {
    console.info(`prompt: ${message ?? ""} (no answer in the preview)`);
    return null;
  };

  const report = (message: string) => post({ type: "error", message, at: last });
  window.addEventListener("error", (event) => {
    report(
      event.error instanceof Error
        ? `${event.error.name === "Error" ? "" : `${event.error.name}: `}${event.error.message}`
        : event.message,
    );
    event.preventDefault();
  });
  window.addEventListener("unhandledrejection", (event) => {
    report(`Uncaught (in promise) ${show(event.reason)}`);
  });

  // Links and forms would navigate the frame away from the student's page: say where they'd go.
  document.addEventListener("click", (event) => {
    const link = (event.target as Element | null)?.closest?.("a[href]");
    if (link && !(link.getAttribute("href") ?? "").startsWith("#")) {
      event.preventDefault();
      // The workspace opens the page if it's one of the student's files; otherwise it says where.
      post({ type: "link", href: link.getAttribute("href") ?? "" });
    }
  });
  document.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const fields = [...new FormData(form).entries()].map(
      ([key, value]) => `${key}=${typeof value === "string" ? value : "(file)"}`,
    );
    console.info(`The form would send: ${fields.join(", ") || "(no named fields)"}`);
  });

  window.addEventListener("load", () => {
    setTimeout(() => {
      finished = true;
      post({ type: "done", steps, ticks });
    }, 0);
  });

  window.addEventListener("message", (event) => {
    if (event.source !== parent) return;
    const data = event.data as { type?: string; id?: number; fn?: string; args?: unknown[] };
    if (data.type !== "call" || typeof data.fn !== "string" || !Array.isArray(data.args)) return;
    ticks = 0;
    started = performance.now();
    try {
      const target =
        runtime.fns[data.fn] ?? (window as unknown as Record<string, unknown>)[data.fn];
      if (typeof target !== "function")
        throw new Error(
          data.fn === "__solve"
            ? "The code didn't run. Look for the error in the Console."
            : `${data.fn} is not a function. Check its name.`,
        );
      const value: unknown = (target as (...args: unknown[]) => unknown)(...data.args);
      // An answer that takes a while (a server's reply, an app after a click) is waited for.
      if (value && typeof (value as { then?: unknown }).then === "function") {
        (value as Promise<unknown>).then(
          (resolved) => post({ type: "result", id: data.id, ok: true, value: plain(resolved) }),
          (error: unknown) =>
            post({
              type: "result",
              id: data.id,
              ok: false,
              error: error instanceof Error ? error.message : show(error),
            }),
        );
        return;
      }
      post({ type: "result", id: data.id, ok: true, value: plain(value) });
    } catch (error) {
      post({
        type: "result",
        id: data.id,
        ok: false,
        error: error instanceof Error ? error.message : show(error),
      });
    }
  });
}

export const LIMITS = { steps: 10_000, ticks: 2_000_000, ms: 3_000 };

/** The runtime as a script to put first in the page. */
export const preludeScript = `(${witnessRuntime.toString()})(${JSON.stringify(LIMITS)});`;
