/* eslint-disable @typescript-eslint/no-explicit-any */
declare const document: any;
declare const window: any;
declare function setTimeout(fn: () => void, ms?: number): unknown;

/**
 * What a scenario does to a page: the clicks and typing of someone using it. Two steps are for
 * apps that talk to a server: `respond` lets every request made so far be answered (until then they
 * wait, so the "Loading..." state can be checked), and `expect` checks the page right there, in the
 * middle of the scenario.
 */
export type ScenarioStep =
  | { click: string }
  | { type: string; text: string }
  | { select: string; value: string }
  | { submit: string }
  | { respond: true }
  | { expect: DomExpect[] };

/**
 * The server a React task talks to, as the task describes it. Each key is `METHOD /path`, as
 * the app calls it (a bare `/path` means GET); the value is what comes back: a status and a JSON
 * body, or `error: true` for a network failure.
 */
export type ApiMock = Record<string, { status?: number; body?: unknown; error?: boolean }>;

/** A request the app must have sent: its method and URL, and its JSON body if one is given. */
export type SentRequest = { method: string; url: string; body?: unknown };

/** What must be true of the page afterwards. Every field given must hold. */
export type DomExpect = {
  selector: string;
  /** The element is there (default) or, with false, isn't. */
  exists?: boolean;
  /** Exactly this many elements match. */
  count?: number;
  /** The first match's text, with white space tidied, equals this. */
  text?: string;
  /** The first match's text contains this. */
  includes?: string;
  /** The first match's value (inputs). */
  value?: string;
  attr?: [name: string, value: string];
  checked?: boolean;
  disabled?: boolean;
  /** The first match's class list includes this class. */
  hasClass?: string;
};

export type ScenarioOutcome =
  { ok: true } | { ok: false; error: string; expected?: string; got?: string };

/**
 * Uses the page the way a person does, then checks what it shows. Written as a function so it's
 * type-checked, then sent as its own source text into the sandbox (a real page in the browser, a
 * small DOM inside the grading engine on the server). Must not use anything outside itself.
 */
function scenarioRuntime() {
  const tidy = (text: unknown) =>
    String(text ?? "")
      .replace(/\s+/g, " ")
      .trim();
  // One turn of the page's event loop. A message is used where there is one, because a browser
  // slows timers in frames nobody is looking at (the preview, while the Tests tab is open), which
  // made a scenario of a few steps take seconds.
  const wait = () =>
    new Promise<void>((resolve) => {
      const Channel = (globalThis as any).MessageChannel;
      if (typeof Channel === "function") {
        const channel = new Channel();
        channel.port1.onmessage = () => {
          channel.port1.close();
          resolve();
        };
        channel.port2.postMessage(0);
      } else setTimeout(resolve, 0);
    });
  const settle = async () => {
    for (let i = 0; i < 4; i += 1) await wait();
  };
  const event = (type: string, init: Record<string, unknown> = {}) => {
    const Make = typeof window.Event === "function" ? window.Event : (globalThis as any).Event;
    const options = { bubbles: true, cancelable: true, ...init };
    if (type === "click" && typeof window.MouseEvent === "function")
      return new window.MouseEvent(type, options);
    return new Make(type, options);
  };
  // A real browser flips a checkbox when a click reaches it; the small DOM used on the server
  // doesn't, so there the scenario flips it first. Found out once, by trying.
  let toggles: boolean | undefined;
  const browserToggles = () => {
    if (toggles === undefined) {
      const probe: any = document.createElement("input");
      probe.type = "checkbox";
      probe.dispatchEvent(event("click"));
      toggles = probe.checked === true;
    }
    return toggles;
  };
  const find = (selector: string) => {
    const found = document.querySelector(selector);
    if (!found) throw new Error(`There's no element matching ${selector}.`);
    return found;
  };
  const setValue = (el: any, value: string) => {
    const proto = Object.getPrototypeOf(el);
    const descriptor = proto && Object.getOwnPropertyDescriptor(proto, "value");
    if (descriptor && typeof descriptor.set === "function") descriptor.set.call(el, value);
    else el.value = value;
  };

  // A pretend server for apps that use fetch. While a scenario runs, answers are held until the
  // scenario says `respond`; outside one (the live preview), they come after a short delay.
  const g = globalThis as any;
  // A page with scripts is loaded by the checks, which say first what the server will answer and
  // whether to hold the answers (so "Loading..." can be seen); an app is started by the scenario.
  const pageMode = g.__pageMode === true;
  let fixtures: Record<string, any> = g.__pageFixtures || {};
  let holding = pageMode && g.__holdFetch === true;
  let waiting: (() => void)[] = [];
  let sent: { method: string; url: string; body?: unknown }[] = [];
  const answerFor = (entry: any) => {
    const status = entry.status ?? 200;
    const text = () =>
      typeof entry.body === "string" ? entry.body : JSON.stringify(entry.body ?? null);
    const reply: any = {
      ok: status >= 200 && status < 300,
      status,
      statusText: status === 200 ? "OK" : String(status),
      headers: { get: () => "application/json" },
      json: async () => JSON.parse(text()),
      text: async () => text(),
    };
    reply.clone = () => answerFor(entry);
    return reply;
  };
  g.__setFixtures = (api: Record<string, any>) => {
    fixtures = api || {};
  };
  // A full-stack playground: requests go out to the student's own server, running beside the app.
  const live = g.__startLive === true;
  let asked = 0;
  const asking = new Map<number, (reply: any) => void>();
  g.__liveAnswer = (id: number, reply: any) => {
    const give = asking.get(id);
    asking.delete(id);
    if (give) give(reply);
  };
  g.fetch = (input: unknown, init: any) => {
    const url = String(input);
    const method = String((init && init.method) || "GET").toUpperCase();
    let body: unknown;
    if (init && init.body !== undefined) {
      try {
        body = JSON.parse(String(init.body));
      } catch {
        body = String(init.body);
      }
    }
    sent.push(body === undefined ? { method, url } : { method, url, body });
    if (live && !holding)
      return new Promise((resolve, reject) => {
        asked += 1;
        const id = asked;
        asking.set(id, (reply: any) =>
          reply && typeof reply.status === "number"
            ? resolve(answerFor(reply))
            : reject(new TypeError("Failed to fetch")),
        );
        g.parent.postMessage(
          { source: "witness-run", type: "fetch", id, method, url, body: body ?? null },
          "*",
        );
      });
    const entry = fixtures[`${method} ${url}`] ?? (method === "GET" ? fixtures[url] : undefined);
    // An engine that answers requests itself (Next.js route handlers) gives a function that does
    // it; the answer is held and delayed like any other.
    const serve = typeof g.__serve === "function" ? g.__serve(method, url, init) : null;
    return new Promise((resolve, reject) => {
      const answer = () => {
        if (serve) {
          serve().then((made: any) => resolve(answerFor(made)), reject);
          return;
        }
        if (!entry)
          return reject(new TypeError(`Failed to fetch: nothing answers ${method} ${url}`));
        if (entry.error) return reject(new TypeError("Failed to fetch"));
        resolve(answerFor(entry));
      };
      if (holding) waiting.push(answer);
      else setTimeout(answer, 400);
    });
  };

  const same = (want: any, got: any): boolean => JSON.stringify(want) === JSON.stringify(got);

  /** The first problem in what the page shows, or null if every expectation holds. */
  const verify = (expects: any[]) => {
    for (const want of expects) {
      const matches = document.querySelectorAll(want.selector);
      const first = matches[0];
      if (want.exists === false) {
        if (first) return fail(`${want.selector} to be gone`, "it's still there");
        continue;
      }
      if (typeof want.count === "number") {
        if (matches.length !== want.count)
          return fail(`${want.count} of ${want.selector}`, `${matches.length} of ${want.selector}`);
      } else if (!first) return fail(`${want.selector} on the page`, "it isn't there");
      if (!first) continue;
      if (want.text !== undefined && tidy(first.textContent) !== tidy(want.text))
        return fail(`${want.selector} to say "${tidy(want.text)}"`, `"${tidy(first.textContent)}"`);
      if (want.includes !== undefined && !tidy(first.textContent).includes(tidy(want.includes)))
        return fail(
          `${want.selector} to include "${tidy(want.includes)}"`,
          `"${tidy(first.textContent)}"`,
        );
      if (want.value !== undefined && String(first.value ?? "") !== want.value)
        return fail(`${want.selector} to hold "${want.value}"`, `"${first.value ?? ""}"`);
      if (want.attr) {
        const got = first.getAttribute(want.attr[0]);
        if (got !== want.attr[1])
          return fail(
            `${want.selector} ${want.attr[0]}="${want.attr[1]}"`,
            `${want.attr[0]}="${got}"`,
          );
      }
      if (want.checked !== undefined && Boolean(first.checked) !== want.checked)
        return fail(
          `${want.selector} ${want.checked ? "checked" : "not checked"}`,
          first.checked ? "checked" : "not checked",
        );
      if (want.disabled !== undefined && Boolean(first.disabled) !== want.disabled)
        return fail(
          `${want.selector} ${want.disabled ? "disabled" : "enabled"}`,
          first.disabled ? "disabled" : "enabled",
        );
      if (
        want.hasClass !== undefined &&
        !String(first.className ?? "")
          .split(/\s+/)
          .includes(want.hasClass)
      )
        return fail(
          `${want.selector} with class ${want.hasClass}`,
          `class="${first.className ?? ""}"`,
        );
    }
    return null;
  };

  g.__scenario = async (
    steps: any[],
    expects: any[],
    api?: any,
    mustSend?: any[],
    startAt?: string,
  ) => {
    holding = true;
    g.__startPath = startAt || "/";
    // A page already made its first requests when it loaded: keep them.
    if (!pageMode) {
      waiting = [];
      sent = [];
      if (api) fixtures = api;
    }
    try {
      // A React task starts every scenario from a freshly mounted app.
      if (typeof g.__mountApp === "function") {
        g.__appError = null;
        g.__mountApp();
        await settle();
        if (g.__appError) throw g.__appError;
      }
      for (const step of steps) {
        if ("expect" in step) {
          const problem = verify(step.expect);
          if (problem) return problem;
          continue;
        }
        if ("respond" in step) {
          const now = waiting;
          waiting = [];
          for (const answer of now) answer();
          await settle();
          continue;
        }
        if ("click" in step) {
          const el = find(step.click);
          if (el.disabled) throw new Error(`${step.click} is disabled, so it can't be clicked.`);
          const kind = String(el.type || "").toLowerCase();
          if (
            el.tagName === "INPUT" &&
            (kind === "checkbox" || kind === "radio") &&
            !browserToggles()
          ) {
            // Like a browser: the box flips first, then the click reaches the page. Set the way
            // a person's click would, so React notices the change.
            const proto = Object.getPrototypeOf(el);
            const descriptor = proto && Object.getOwnPropertyDescriptor(proto, "checked");
            const next = kind === "radio" ? true : !el.checked;
            if (descriptor && typeof descriptor.set === "function") descriptor.set.call(el, next);
            else el.checked = next;
            el.dispatchEvent(event("click"));
            // A browser then announces the change; Vue and Angular listen for these, not the click.
            el.dispatchEvent(event("input"));
            el.dispatchEvent(event("change"));
          } else if (typeof el.click === "function") el.click();
          else el.dispatchEvent(event("click"));
        } else if ("type" in step) {
          const el = find(step.type);
          // Tell the page the box was entered, without really focusing it: a browser frame
          // refuses focus that no person asked for, and logs a warning each time.
          el.dispatchEvent(event("focusin"));
          setValue(el, step.text);
          el.dispatchEvent(event("input"));
          el.dispatchEvent(event("change"));
        } else if ("select" in step) {
          const el = find(step.select);
          // An option without a value attribute takes its text as its value in a browser; the
          // server's small DOM doesn't, so write the browser's answer in before choosing.
          if (el.tagName === "SELECT") {
            for (const option of Array.from(el.querySelectorAll("option")) as any[])
              if (!option.hasAttribute("value"))
                option.setAttribute("value", String(option.textContent ?? "").trim());
          }
          setValue(el, step.value);
          if (el.tagName === "SELECT" && el.value !== step.value) {
            const options = Array.from(el.querySelectorAll("option")) as any[];
            if (!options.some((option) => option.value === step.value))
              throw new Error(`${step.select} has no option with the value "${step.value}".`);
            // The engine's selected setter un-selects the old option itself, so only ever set the new one.
            const chosen = options.find((option) => option.value === step.value);
            if (chosen) chosen.selected = true;
          }
          el.dispatchEvent(event("change"));
        } else if ("submit" in step) {
          find(step.submit).dispatchEvent(event("submit"));
        }
        await settle();
        if (g.__appError) throw g.__appError;
      }
      await settle();
      if (g.__appError) throw g.__appError;
      const problem = verify(expects);
      if (problem) return problem;
      for (const want of mustSend || []) {
        const found = sent.some(
          (made) =>
            made.method === String(want.method).toUpperCase() &&
            made.url === want.url &&
            (want.body === undefined || same(want.body, made.body)),
        );
        if (!found) {
          const label = `${String(want.method).toUpperCase()} ${want.url}${
            want.body === undefined ? "" : " with " + JSON.stringify(want.body)
          }`;
          const made = sent.length
            ? sent
                .map(
                  (one) =>
                    `${one.method} ${one.url}${one.body === undefined ? "" : " " + JSON.stringify(one.body)}`,
                )
                .join(", ")
            : "no requests";
          return fail(`the app to send ${label}`, made);
        }
      }
      return { ok: true };
    } catch (error: any) {
      return { ok: false, error: String(error && error.message ? error.message : error) };
    } finally {
      // Outside a scenario the live preview answers by itself again.
      holding = false;
      for (const answer of waiting) answer();
      waiting = [];
    }
  };
  const fail = (expected: string, got: string) => ({
    ok: false,
    error: `Expected ${expected}, but found ${got}.`,
    expected,
    got,
  });
}

export const SCENARIO_RUNTIME = `(${scenarioRuntime.toString()})();\n`;
