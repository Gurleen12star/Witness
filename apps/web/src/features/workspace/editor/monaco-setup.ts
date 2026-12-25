/**
 * Monaco, the editor inside VS Code, with only what Witness needs: HTML, CSS and JavaScript, their
 * language services in workers, and ghost text. Loaded only when the workspace
 * opens the editor, never with the page.
 */
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js";
import "monaco-editor/esm/vs/editor/editor.all.js";
import "monaco-editor/esm/vs/basic-languages/html/html.contribution.js";
import "monaco-editor/esm/vs/basic-languages/css/css.contribution.js";
import "monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js";
import "monaco-editor/esm/vs/basic-languages/sql/sql.contribution.js";
import "monaco-editor/esm/vs/basic-languages/python/python.contribution.js";
import "monaco-editor/esm/vs/basic-languages/java/java.contribution.js";
import "monaco-editor/esm/vs/basic-languages/go/go.contribution.js";
import "monaco-editor/esm/vs/basic-languages/csharp/csharp.contribution.js";
import "monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution.js";
import "monaco-editor/esm/vs/basic-languages/shell/shell.contribution.js";
import "monaco-editor/esm/vs/language/html/monaco.contribution.js";
import "monaco-editor/esm/vs/language/css/monaco.contribution.js";
import * as typescriptContribution from "monaco-editor/esm/vs/language/typescript/monaco.contribution.js";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker.js?worker";
import HtmlWorker from "monaco-editor/esm/vs/language/html/html.worker.js?worker";
import CssWorker from "monaco-editor/esm/vs/language/css/css.worker.js?worker";
import TsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker.js?worker";
import { PYTHON_TOKENS } from "./python-tokens";
import { ghostFor, ghostLanguage } from "./ghost";
import type * as MonacoMain from "monaco-editor";

declare global {
  interface Window {
    MonacoEnvironment?: { getWorker(workerId: string, label: string): Worker };
  }
}

window.MonacoEnvironment = {
  getWorker(_id, label) {
    if (label === "html") return new HtmlWorker();
    if (label === "css") return new CssWorker();
    if (label === "javascript" || label === "typescript") return new TsWorker();
    return new EditorWorker();
  },
};

/** Colours from the site's own tokens, so the editor matches each theme. */
function css(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

export function applyTheme(dark: boolean) {
  const name = dark ? "witness-dark" : "witness-light";
  monaco.editor.defineTheme(name, {
    base: dark ? "vs-dark" : "vs",
    inherit: true,
    rules: [
      {
        token: "keyword",
        foreground: css("--code-keyword", dark ? "#c4b5fd" : "#7c3aed").slice(1),
      },
      { token: "string", foreground: css("--code-string", dark ? "#86efac" : "#166534").slice(1) },
      { token: "number", foreground: css("--code-number", dark ? "#fdba74" : "#c2410c").slice(1) },
      { token: "tag", foreground: css("--code-function", dark ? "#93c5fd" : "#1d4ed8").slice(1) },
      {
        token: "attribute.name",
        foreground: css("--code-type", dark ? "#67e8f9" : "#0e7490").slice(1),
      },
      {
        token: "attribute.value",
        foreground: css("--code-string", dark ? "#86efac" : "#166534").slice(1),
      },
      ...(
        [
          ["function", "--code-function", dark ? "#93c5fd" : "#1d4ed8", ""],
          ["type", "--code-type", dark ? "#67e8f9" : "#0e7490", ""],
          ["type.identifier", "--code-type", dark ? "#67e8f9" : "#0e7490", ""],
          ["constant", "--code-number", dark ? "#fdba74" : "#c2410c", ""],
          ["variable.language", "--code-keyword", dark ? "#c4b5fd" : "#7c3aed", "italic"],
          ["variable.parameter", "--code-parameter", dark ? "#f0abfc" : "#a21caf", ""],
          ["decorator", "--code-type", dark ? "#67e8f9" : "#0e7490", "italic"],
          ["string.escape", "--code-number", dark ? "#fdba74" : "#c2410c", ""],
          ["delimiter", "--code-operator", dark ? "#d4d4d4" : "#57534e", ""],
          ["operator", "--code-operator", dark ? "#d4d4d4" : "#57534e", ""],
        ] as const
      ).map(([token, name, fallback, fontStyle]) => ({
        token,
        foreground: css(name, fallback).slice(1),
        fontStyle,
      })),
      {
        token: "comment",
        foreground: css("--muted", dark ? "#a1a1a1" : "#5c5c5a").slice(1),
        fontStyle: "italic",
      },
    ],
    colors: {
      "editor.background": css("--code-bg", dark ? "#0e1116" : "#f8f9fb"),
      "editor.foreground": css("--ink", dark ? "#f5f5f5" : "#0a0a0a"),
      "editorLineNumber.foreground": css("--muted", dark ? "#a1a1a1" : "#5c5c5a"),
      // The last empty line's number is dimmed by default: too faint to read.
      "editorLineNumber.dimmedForeground": css("--muted", dark ? "#a1a1a1" : "#5c5c5a"),
      "editorLineNumber.activeForeground": css("--ink", dark ? "#f5f5f5" : "#0a0a0a"),
      "editor.lineHighlightBackground": dark ? "#18202a" : "#eceff4",
      "editorCursor.foreground": css("--signal", dark ? "#ff6b1a" : "#c2410c"),
      "editor.selectionBackground": dark ? "#5a2a0e" : "#ffd9c2",
      "editorGutter.background": css("--code-gutter", dark ? "#151a21" : "#eef1f5"),
      "editorWidget.background": css("--surface", dark ? "#121212" : "#f5f5f4"),
      "editorHoverWidget.background": css("--surface", dark ? "#121212" : "#f5f5f4"),
      "editorHoverWidget.border": css("--line-strong", dark ? "#3a3a3a" : "#c9c9c6"),
    },
  });
  monaco.editor.setTheme(name);
}

/** The lesson examples each model may ghost from; a model not in here gets no ghost text. */
const ghosts = new WeakMap<MonacoMain.editor.ITextModel, readonly string[]>();

/** Turns ghost text on for a model, with the lines it may suggest, or off with null. */
export function setGhost(
  model: MonacoMain.editor.ITextModel,
  references: readonly string[] | null,
) {
  if (references) ghosts.set(model, references);
  else ghosts.delete(model);
}

let ghostsRegistered = false;
/** Ghost text: the faint rest of the line, from the lesson's own examples. Tab takes it. */
function registerGhosts() {
  if (ghostsRegistered) return;
  ghostsRegistered = true;
  for (const language of ["html", "css", "javascript", "typescript", "python", "sql"]) {
    monaco.languages.registerInlineCompletionsProvider(language, {
      provideInlineCompletions(model, position) {
        const references = ghosts.get(model as unknown as MonacoMain.editor.ITextModel);
        if (!references) return { items: [] };
        const line = model.getLineContent(position.lineNumber);
        let previous: string | null = null;
        for (let number = position.lineNumber - 1; number >= 1; number--) {
          const text = model.getLineContent(number);
          if (text.trim()) {
            previous = text;
            break;
          }
        }
        const text = ghostFor({
          language: ghostLanguage(model.getLanguageId()),
          before: line.slice(0, position.column - 1),
          after: line.slice(position.column - 1),
          previous,
          references,
        });
        if (!text) return { items: [] };
        return {
          items: [
            {
              insertText: text,
              range: new monaco.Range(
                position.lineNumber,
                position.column,
                position.lineNumber,
                position.column,
              ),
            },
          ],
        };
      },
      disposeInlineCompletions() {},
    });
  }
}

registerGhosts();
// Plain JavaScript, as students write it: no TypeScript complaints, but real syntax errors.
// The module's own typings are empty; the full editor's typings describe what it exports.
const { javascriptDefaults, ScriptTarget } =
  typescriptContribution as unknown as typeof MonacoMain.typescript;
javascriptDefaults.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: false });
javascriptDefaults.setCompilerOptions({
  allowNonTsExtensions: true,
  checkJs: false,
  target: ScriptTarget.ES2020,
  // React tasks are written in JSX: let the editor read it (1 is "preserve").
  jsx: 1,
});

/**
 * Each language's brackets, auto-closing and indentation rules. Monaco loads them lazily, the
 * first time a file of that language opens, so a student typing at once could get a few lines
 * without auto-closing brackets. Loading them up front, before the editor shows, removes the race.
 */
const LANGUAGE_RULES: Record<
  string,
  () => Promise<{ conf: MonacoMain.languages.LanguageConfiguration }>
> = {
  javascript: () => import("monaco-editor/esm/vs/basic-languages/javascript/javascript.js"),
  html: () => import("monaco-editor/esm/vs/basic-languages/html/html.js"),
  css: () => import("monaco-editor/esm/vs/basic-languages/css/css.js"),
  python: () => import("monaco-editor/esm/vs/basic-languages/python/python.js"),
  java: () => import("monaco-editor/esm/vs/basic-languages/java/java.js"),
  go: () => import("monaco-editor/esm/vs/basic-languages/go/go.js"),
  csharp: () => import("monaco-editor/esm/vs/basic-languages/csharp/csharp.js"),
  cpp: () => import("monaco-editor/esm/vs/basic-languages/cpp/cpp.js"),
  shell: () => import("monaco-editor/esm/vs/basic-languages/shell/shell.js"),
  sql: () => import("monaco-editor/esm/vs/basic-languages/sql/sql.js"),
};

export const languagesReady: Promise<void> = Promise.all(
  Object.entries(LANGUAGE_RULES).map(async ([id, load]) => {
    try {
      const { conf } = await load();
      monaco.languages.setLanguageConfiguration(id, conf);
    } catch {
      // A language that can't load still opens; it only misses its bracket rules.
    }
  }),
).then(() => {
  // After Monaco's own Python rules, so these are the ones that stay.
  monaco.languages.setMonarchTokensProvider("python", PYTHON_TOKENS);
});

export { monaco };
