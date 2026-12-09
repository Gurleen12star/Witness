/**
 * Checks on pages and files: what the HTML says, what the CSS makes of it, and whether files
 * exist. Kept apart from the JavaScript checks so a website loads this only when it checks pages.
 */

import {
  resolvePath,
  type Check,
  type CheckResult,
  type FilePath,
  type Files,
} from "./curriculum.js";
import { cascadedValue, normaliseCss, parseCss, type StyledElement } from "./css.js";

/* ------------------------------------------------------------------------------ HTML checks */

/** The little of the DOM the checks need, so they run on a browser document or on jsdom's. */
export interface ElementLike {
  readonly textContent: string | null;
  getAttribute(name: string): string | null;
  hasAttribute(name: string): boolean;
  compareDocumentPosition(other: ElementLike): number;
}
export interface DocumentLike {
  readonly doctype: { readonly name: string } | null;
  querySelector(selector: string): ElementLike | null;
  querySelectorAll(selector: string): ArrayLike<ElementLike>;
}

const FOLLOWING = 4;
const squash = (text: string | null) => (text ?? "").replace(/\s+/g, " ").trim();
const quote = (text: string) => `"${text}"`;

/**
 * Judges one HTML check against a page (built with scripts off). CSS checks also read `css`, the
 * stylesheets the page links (see `linkedCss`), after any <style> tags on the page.
 */
export function judgeHtml(check: Check, page: DocumentLike, css = ""): CheckResult {
  const result = (passed: boolean, expected?: string, got?: string): CheckResult => ({
    label: check.label,
    passed,
    ...(expected === undefined ? {} : { expected }),
    ...(got === undefined ? {} : { got }),
  });
  try {
    switch (check.kind) {
      case "doctype": {
        const name = page.doctype?.name.toLowerCase();
        return result(
          name === "html",
          "<!DOCTYPE html> on the first line",
          name ? `<!DOCTYPE ${name}>` : "no doctype",
        );
      }
      case "exists": {
        const found = page.querySelector(check.selector) !== null;
        return result(found, `a ${check.selector} element`, found ? "found" : "not found");
      }
      case "count": {
        const count = page.querySelectorAll(check.selector).length;
        const min = check.min ?? 0;
        const max = check.max ?? Number.POSITIVE_INFINITY;
        const expected =
          check.min !== undefined && check.max !== undefined && check.min === check.max
            ? `exactly ${check.min}`
            : [
                check.min !== undefined ? `at least ${check.min}` : "",
                check.max !== undefined ? `at most ${check.max}` : "",
              ]
                .filter(Boolean)
                .join(" and ");
        return result(count >= min && count <= max, `${expected} ${check.selector}`, `${count}`);
      }
      case "text": {
        const element = page.querySelector(check.selector);
        if (!element) return result(false, `a ${check.selector} element`, "not found");
        const text = squash(element.textContent);
        if (check.equals !== undefined) {
          return result(text === squash(check.equals), quote(squash(check.equals)), quote(text));
        }
        const wanted = squash(check.includes ?? "");
        return result(
          text.toLowerCase().includes(wanted.toLowerCase()) && text.length > 0,
          wanted ? `text containing ${quote(wanted)}` : "some text",
          text ? quote(text) : "empty",
        );
      }
      case "attr": {
        const element = page.querySelector(check.selector);
        if (!element) return result(false, `a ${check.selector} element`, "not found");
        if (check.present !== undefined) {
          const has = element.hasAttribute(check.name);
          return result(
            has === check.present,
            check.present ? `a ${check.name} attribute` : `no ${check.name} attribute`,
            has ? `${check.name} is set` : `no ${check.name}`,
          );
        }
        const value = element.getAttribute(check.name);
        if (check.equals !== undefined) {
          return result(
            value === check.equals,
            `${check.name}=${quote(check.equals)}`,
            value === null ? `no ${check.name}` : `${check.name}=${quote(value)}`,
          );
        }
        return result(
          value !== null && value.trim() !== "",
          `a ${check.name} value`,
          value === null ? `no ${check.name}` : `${check.name}=${quote(value)}`,
        );
      }
      case "order": {
        const elements = check.selectors.map((selector) => page.querySelector(selector));
        const missing = check.selectors.filter((_, index) => !elements[index]);
        if (missing.length > 0)
          return result(false, check.selectors.join(", then "), `missing ${missing.join(", ")}`);
        const inOrder = elements.every((element, index) => {
          const next = elements[index + 1];
          return (
            !next || ((element as ElementLike).compareDocumentPosition(next) & FOLLOWING) !== 0
          );
        });
        return result(
          inOrder,
          check.selectors.join(", then "),
          inOrder ? "in that order" : "in a different order",
        );
      }
      case "sheet": {
        const sheets = Array.from(page.querySelectorAll("style"), (tag) => tag.textContent ?? "");
        const written = [...sheets, css]
          .join("\n")
          .replace(/\/\*[\s\S]*?(\*\/|$)/g, " ")
          .replace(/\s+/g, " ");
        let found = false;
        try {
          found = new RegExp(check.pattern, "i").test(written);
        } catch {
          found = false;
        }
        return result(found, undefined, found ? "found" : "not in your stylesheet");
      }
      case "style": {
        const element = page.querySelector(check.selector);
        if (!element) return result(false, `a ${check.selector} element`, "not found");
        const sheets = Array.from(page.querySelectorAll("style"), (tag) => tag.textContent ?? "");
        const rules = parseCss([...sheets, css].join("\n"));
        const raw = cascadedValue(
          element as unknown as StyledElement,
          check.property,
          rules,
          check.at,
        );
        const value = raw === null ? null : normaliseCss(raw);
        const got = value === null ? `no ${check.property} set` : `${check.property}: ${raw}`;
        if (check.not) {
          const refused = check.not.map(normaliseCss);
          return result(
            value === null || !refused.includes(value),
            `${check.property} not ${check.not.join(" or ")} on ${check.selector}`,
            got,
          );
        }
        const wanted = check.equals?.map(normaliseCss);
        if (!wanted) return result(value !== null, `a ${check.property} on ${check.selector}`, got);
        return result(
          value !== null && wanted.includes(value),
          `${check.property}: ${check.equals?.[0] ?? ""} on ${check.selector}`,
          got,
        );
      }
      default:
        return result(false, undefined, "This check is for JavaScript, not a page.");
    }
  } catch {
    // An invalid selector is a content bug; fail the check rather than the whole run.
    return result(false, undefined, "This check couldn't run.");
  }
}

/** The CSS a page loads: the stylesheets it links that are among the files, in order, as a browser would. */
export function linkedCss(page: DocumentLike, pagePath: FilePath, files: Files): string {
  return Array.from(page.querySelectorAll('link[rel~="stylesheet"][href]'), (link) => {
    const path = resolvePath(pagePath, link.getAttribute("href") ?? "");
    return path && path.endsWith(".css") ? (files[path] ?? "") : "";
  }).join("\n");
}

/**
 * Judges a check that reads files rather than running code: a file that must exist, or a check on
 * one of the pages (index.html unless the check names another). `page` parses a page, so the
 * caller can parse each one once.
 */
export function judgeFiles(
  check: Check,
  files: Files,
  page: (path: FilePath) => DocumentLike,
): CheckResult {
  const path = check.page ?? "index.html";
  if (check.kind === "file") {
    const found = (files[check.path] ?? "").trim() !== "";
    return {
      label: check.label,
      passed: found,
      expected: check.path,
      got: files[check.path] === undefined ? "no such file" : found ? "found" : "empty",
    };
  }
  const html = files[path];
  if (html === undefined)
    return { label: check.label, passed: false, expected: path, got: "no such file" };
  if (check.kind === "doctype")
    return { label: check.label, passed: /^\s*<!doctype html\s*>/i.test(html) };
  const document = page(path);
  return judgeHtml(
    check,
    document,
    check.kind === "style" || check.kind === "sheet" ? linkedCss(document, path, files) : "",
  );
}
