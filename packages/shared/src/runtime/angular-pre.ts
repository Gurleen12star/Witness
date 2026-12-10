import type { Files } from "../curriculum.js";

/** The file an Angular task starts from: the root component, as in `ng new`. */
export const ANGULAR_ENTRY = "app.component.ts";

/** Where the page's own bits end: past a string, a template string or a comment starting at `i`. */
function skipQuoted(src: string, i: number): number {
  const q = src[i];
  if (q === "'" || q === '"') {
    let j = i + 1;
    while (j < src.length && src[j] !== q) j += src[j] === "\\" ? 2 : 1;
    return j + 1;
  }
  if (q === "`") {
    let j = i + 1;
    while (j < src.length && src[j] !== "`") {
      if (src[j] === "\\") j += 2;
      else if (src[j] === "$" && src[j + 1] === "{") j = skipBalanced(src, j + 1, "{", "}");
      else j += 1;
    }
    return j + 1;
  }
  if (q === "/" && src[i + 1] === "/") {
    const end = src.indexOf("\n", i);
    return end < 0 ? src.length : end;
  }
  if (q === "/" && src[i + 1] === "*") {
    const end = src.indexOf("*/", i + 2);
    return end < 0 ? src.length : end + 2;
  }
  return i + 1;
}

/** The index just past the bracket that closes the one at `i`, ignoring brackets in strings. */
function skipBalanced(src: string, i: number, open: string, close: string): number {
  let depth = 0;
  let j = i;
  while (j < src.length) {
    const c = src[j] as string;
    if (
      c === "'" ||
      c === '"' ||
      c === "`" ||
      (c === "/" && (src[j + 1] === "/" || src[j + 1] === "*"))
    ) {
      j = skipQuoted(src, j);
      continue;
    }
    if (c === open) depth += 1;
    else if (c === close) {
      depth -= 1;
      if (depth === 0) return j + 1;
    }
    j += 1;
  }
  return src.length;
}

const join = (dir: string, request: string): string => {
  const parts = dir ? dir.split("/") : [];
  for (const part of request.split("/")) {
    if (part === "." || part === "") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
};

/** `templateUrl` and `styleUrl(s)` become the file's text, as the Angular build does. */
function inlineFiles(source: string, file: string, files: Files): string {
  const dir = file.includes("/") ? file.slice(0, file.lastIndexOf("/")) : "";
  const read = (url: string): string => {
    const text = files[join(dir, url)];
    if (text === undefined)
      throw new Error(`Could not find ${url}. Make a file with that name next to ${file}.`);
    return text;
  };
  return source
    .replace(
      /\btemplateUrl\s*:\s*(["'`])([^"'`]+)\1/g,
      (_m, _q, url: string) => `template: ${JSON.stringify(read(url))}`,
    )
    .replace(
      /\bstyleUrl\s*:\s*(["'`])([^"'`]+)\1/g,
      (_m, _q, url: string) => `styles: [${JSON.stringify(read(url))}]`,
    )
    .replace(/\bstyleUrls\s*:\s*\[([^\]]*)\]/g, (_m, list: string) => {
      const urls = [...list.matchAll(/(["'`])([^"'`]+)\1/g)].map((m) => m[2] as string);
      return `styles: [${urls.map((url) => JSON.stringify(read(url))).join(", ")}]`;
    });
}

type Found = {
  start: number;
  end: number;
  name: string;
  args: string;
};

type ClassInfo = {
  decorator?: Found;
  members: { name: string; member: string; args: string }[];
  params: { index: number; args: string }[];
  open: number;
};

const MODIFIERS = new Set([
  "public",
  "private",
  "protected",
  "readonly",
  "static",
  "async",
  "get",
  "set",
  "declare",
  "override",
  "accessor",
]);

/**
 * Angular is written with decorators, which the compiler the browser and the server share does
 * not read. This turns each decorator into plain data the runtime reads: `@Component({...}) class
 * X` becomes `class X { static __ng = { kind: "Component", meta: {...}, members: [...] } }`, so a
 * decorated member (`@Input() name`) is listed in `members`, and the types of the constructor's
 * parameters are listed in `params`, for injection. Line numbers stay where they were.
 */
export function angularPre(source: string, file: string, files: Files): string {
  const text = inlineFiles(source, file, files);
  if (!text.includes("@")) return text;
  const edits: { at: number; remove: number; insert: string }[] = [];
  const classes: ClassInfo[] = [];
  let pending: Found[] = [];
  let current: ClassInfo | null = null;
  let classBodyEnd = -1;
  let i = 0;

  const skipSpace = (j: number) => {
    while (j < text.length && /\s/.test(text[j] as string)) j += 1;
    return j;
  };
  const blank = (from: number, to: number) => text.slice(from, to).replace(/[^\n]/g, "");

  while (i < text.length) {
    const c = text[i] as string;
    if (
      c === "'" ||
      c === '"' ||
      c === "`" ||
      (c === "/" && (text[i + 1] === "/" || text[i + 1] === "*"))
    ) {
      i = skipQuoted(text, i);
      continue;
    }
    if (current && classBodyEnd >= 0 && i >= classBodyEnd) {
      current = null;
      classBodyEnd = -1;
    }
    if (c === "@" && /[A-Za-z_]/.test(text[i + 1] ?? "")) {
      const match = /^@([A-Za-z_$][\w$]*)/.exec(text.slice(i, i + 80)) as RegExpExecArray;
      let end = i + match[0].length;
      let args = "";
      let after = skipSpace(end);
      if (text[end] === "(") {
        const close = skipBalanced(text, end, "(", ")");
        args = text.slice(end + 1, close - 1);
        end = close;
        after = skipSpace(end);
      }
      const found: Found = { start: i, end, name: match[1] as string, args };
      edits.push({ at: i, remove: end - i, insert: blank(i, end) });
      pending.push(found);
      // More decorators on the same thing?
      if (text[after] === "@") {
        i = end;
        continue;
      }
      const rest = text.slice(after, after + 200);
      const cls = /^(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/.exec(
        rest,
      );
      if (cls) {
        // The first `{` after the class name opens the body.
        let open = after + cls[0].length;
        while (open < text.length && text[open] !== "{") {
          if (text[open] === "(") open = skipBalanced(text, open, "(", ")");
          else open += 1;
        }
        const info: ClassInfo = {
          decorator: pending[pending.length - 1] as Found,
          members: [],
          params: [],
          open,
        };
        // Several class decorators: the component one is the one that counts.
        const main = pending.find((d) =>
          /^(Component|Injectable|Pipe|Directive|NgModule)$/.test(d.name),
        );
        if (main) info.decorator = main;
        classes.push(info);
        current = info;
        classBodyEnd = skipBalanced(text, open, "{", "}");
        pending = [];
        i = end;
        continue;
      }
      // A decorator on a member, or on a constructor parameter.
      let before = i - 1;
      while (before >= 0 && /\s/.test(text[before] as string)) before -= 1;
      const inParams = text[before] === "(" || text[before] === ",";
      let j = after;
      let name = "";
      while (j < text.length) {
        const word = /^[A-Za-z_$][\w$]*/.exec(text.slice(j, j + 80));
        if (!word) break;
        if (MODIFIERS.has(word[0]) && /\s/.test(text[j + word[0].length] ?? "")) {
          j = skipSpace(j + word[0].length);
          continue;
        }
        name = word[0];
        break;
      }
      if (current) {
        for (const d of pending) {
          if (inParams) current.params.push({ index: -1, args: d.args });
          else current.members.push({ name, member: d.name, args: d.args });
        }
      }
      pending = [];
      i = end;
      continue;
    }
    i += 1;
  }

  // Apply the edits from the back, so the places stay right: first drop the decorators, then add
  // the data to each class.
  const inserts = classes
    .filter((info) => info.decorator)
    .map((info) => {
      const decorator = info.decorator as Found;
      // Types of the constructor's parameters, for injection.
      const ctor = /\bconstructor\s*\(/.exec(text.slice(info.open));
      let params = "[]";
      if (ctor) {
        const from = info.open + ctor.index + ctor[0].length - 1;
        const close = skipBalanced(text, from, "(", ")");
        const list = text.slice(from + 1, close - 1);
        const parts: string[] = [];
        let depth = 0;
        let last = 0;
        for (let k = 0; k < list.length; k += 1) {
          const ch = list[k] as string;
          if ("(<[{".includes(ch)) depth += 1;
          else if (")>]}".includes(ch)) depth -= 1;
          else if (ch === "," && depth === 0) {
            parts.push(list.slice(last, k));
            last = k + 1;
          }
        }
        if (list.slice(last).trim()) parts.push(list.slice(last));
        const types = parts.map((part) => {
          const inject = /@Inject\(\s*([^)]*?)\s*\)/.exec(part);
          if (inject) return inject[1] as string;
          const clean = part.replace(/@[A-Za-z_$][\w$]*(?:\([^)]*\))?/g, "");
          const typed = /:\s*([A-Za-z_$][\w$.]*)/.exec(clean);
          const type = typed?.[1];
          return type && !/^(string|number|boolean|any|unknown|object|void)$/.test(type)
            ? type
            : "undefined";
        });
        params = `[${types.join(", ")}]`;
      }
      const members = info.members
        .map(
          (m) =>
            `[${JSON.stringify(m.member)}, ${JSON.stringify(m.name)}, (${m.args || "undefined"})]`,
        )
        .join(", ");
      return {
        at: info.open + 1,
        text: ` static __ng = { kind: ${JSON.stringify(decorator.name)}, meta: (${decorator.args || "{}"}), members: [${members}], params: () => ${params} };`,
      };
    });

  let out = text;
  const all = [
    ...edits.map((e) => ({ at: e.at, remove: e.remove, insert: e.insert })),
    ...inserts.map((e) => ({ at: e.at, remove: 0, insert: e.text })),
  ].sort((a, b) => b.at - a.at || b.remove - a.remove);
  for (const edit of all)
    out = out.slice(0, edit.at) + edit.insert + out.slice(edit.at + edit.remove);
  return out;
}
