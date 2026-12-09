/* eslint-disable @typescript-eslint/no-explicit-any */
declare const document: any;
declare const window: any;
declare function setTimeout(fn: () => void, ms?: number): unknown;

/** What a scenario does to a page: the clicks and typing of someone using it. */
export type ScenarioStep =
  | { click: string }
  | { type: string; text: string }
  | { select: string; value: string }
  | { submit: string };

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
  const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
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

  (globalThis as any).__scenario = async (steps: any[], expects: any[]) => {
    try {
      // A React task starts every scenario from a freshly mounted app.
      if (typeof (globalThis as any).__mountApp === "function") {
        (globalThis as any).__mountApp();
        await settle();
      }
      for (const step of steps) {
        if ("click" in step) {
          const el = find(step.click);
          if (el.disabled) throw new Error(`${step.click} is disabled, so it can't be clicked.`);
          if (typeof el.click === "function") el.click();
          else el.dispatchEvent(event("click"));
        } else if ("type" in step) {
          const el = find(step.type);
          el.focus?.();
          setValue(el, step.text);
          el.dispatchEvent(event("input"));
          el.dispatchEvent(event("change"));
        } else if ("select" in step) {
          const el = find(step.select);
          setValue(el, step.value);
          el.dispatchEvent(event("change"));
        } else if ("submit" in step) {
          find(step.submit).dispatchEvent(event("submit"));
        }
        await settle();
      }
      await settle();
      for (const want of expects) {
        const matches = document.querySelectorAll(want.selector);
        const first = matches[0];
        if (want.exists === false) {
          if (first) return fail(`${want.selector} to be gone`, "it's still there");
          continue;
        }
        if (typeof want.count === "number") {
          if (matches.length !== want.count)
            return fail(
              `${want.count} of ${want.selector}`,
              `${matches.length} of ${want.selector}`,
            );
        } else if (!first) return fail(`${want.selector} on the page`, "it isn't there");
        if (!first) continue;
        if (want.text !== undefined && tidy(first.textContent) !== tidy(want.text))
          return fail(
            `${want.selector} to say "${tidy(want.text)}"`,
            `"${tidy(first.textContent)}"`,
          );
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
      return { ok: true };
    } catch (error: any) {
      return { ok: false, error: String(error && error.message ? error.message : error) };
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
