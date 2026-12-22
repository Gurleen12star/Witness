import { languageOf, type FilePath } from "@witness/shared";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type * as MonacoSetup from "./monaco-setup";
import { explainAt } from "@witness/content";
import { readAppliedTheme, subscribeToTheme } from "@/lib/theme";
import { PlainEditor } from "./PlainEditor";

type Monaco = typeof MonacoSetup;
type Editor = ReturnType<Monaco["monaco"]["editor"]["create"]>;

export type LineMark = { file: FilePath; lines: number[]; tone: "focus" | "witty" | "error" };

type Props = {
  file: FilePath;
  value: string;
  onChange: (value: string) => void;
  readOnly: boolean;
  fontSize: number;
  /** Lines to light up: those of a flowchart box, a replay step, Witty's edits, an error. */
  marks: readonly LineMark[];
  /** Where pasting and dropping text is off (tasks and tests). */
  onPasteBlocked?: ((kind: "paste" | "drop") => void) | undefined;
  /** A large block of code appeared at once, which typing doesn't do (an extension, a script). */
  onBurst?: (() => void) | undefined;
  onRun?: (() => void) | undefined;
  /** The line the cursor is on, for "Explain" and the flowchart. */
  onCursor?: ((line: number) => void) | undefined;
  /** Reveal this line (a flowchart box was clicked). Changes each time it's asked. */
  reveal?: { line: number; at: number } | undefined;
  /** Lessons only: the lines ghost text may suggest. Undefined turns ghost text off. */
  ghost?: readonly string[] | undefined;
  /** Clicking a keyword or a boilerplate line explains it; null when the click meant nothing. */
  onExplain?: ((found: Explained | null) => void) | undefined;
};

export type Explained = { title: string; meaning: string; line: number };

/** One change that adds more than this many characters isn't typing. */
const BURST_CHARACTERS = 150;

let loading: Promise<Monaco> | null = null;
/** Monaco loads once, on first use; until then (or if it can't) the plain editor stands in. */
const loadMonaco = () => (loading ??= import("./monaco-setup"));

const getServerTheme = () => "light" as const;

/** The code editor: Monaco once loaded, the plain editor before then and if it fails. */
export function CodeEditor(props: Props) {
  const [api, setApi] = useState<Monaco | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    loadMonaco().then(
      (loaded) => live && setApi(loaded),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, []);

  if (!api || failed) {
    return (
      <PlainEditor
        value={props.value}
        onChange={props.onChange}
        label={`${props.file} editor`}
        readOnly={props.readOnly}
        fontSize={props.fontSize}
        onPasteBlocked={props.onPasteBlocked}
        onBurst={props.onBurst}
      />
    );
  }
  return <MonacoEditor api={api} {...props} />;
}

function MonacoEditor({
  api,
  file,
  value,
  onChange,
  readOnly,
  fontSize,
  marks,
  onPasteBlocked,
  onBurst,
  onRun,
  onCursor,
  reveal,
  ghost,
  onExplain,
}: Props & { api: Monaco }) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<Editor | null>(null);
  const decorations = useRef<ReturnType<Editor["createDecorationsCollection"]> | null>(null);
  // What the editor itself reported recently. React hands these back as `value` a moment later,
  // possibly after more typing; they're echoes, not changes from outside, and must not be applied.
  const echoes = useRef<string[]>([]);
  const callbacks = useRef({ onChange, onPasteBlocked, onBurst, onRun, onCursor, onExplain });
  /** Set while the app itself puts text in (a new lesson, Witty's edit): not the student's doing. */
  const outside = useRef(false);
  // Monaco's listeners are set up once; they read the latest callbacks from here.
  useLayoutEffect(() => {
    callbacks.current = { onChange, onPasteBlocked, onBurst, onRun, onCursor, onExplain };
  });
  const theme = useSyncExternalStore(subscribeToTheme, readAppliedTheme, getServerTheme);
  const { monaco } = api;

  // One editor for the column; each file is its own model, so undo history stays per file.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const instance = monaco.editor.create(element, {
      automaticLayout: true,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontFamily: "'IBM Plex Mono', ui-monospace, Menlo, monospace",
      fontLigatures: false,
      tabSize: 2,
      wordWrap: "off",
      renderLineHighlight: "line",
      smoothScrolling: true,
      padding: { top: 12, bottom: 12 },
      fixedOverflowWidgets: true,
      ariaLabel: "Code editor. Press Escape, then Tab, to leave it.",
      tabFocusMode: false,
      stickyScroll: { enabled: false },
      // Enter always starts a new line, as beginners expect; Tab takes a suggestion.
      acceptSuggestionOnEnter: "off",
    });
    editor.current = instance;
    decorations.current = instance.createDecorationsCollection();
    const changes = instance.onDidChangeModelContent((event) => {
      const model = instance.getModel();
      if (!model) return;
      if (
        callbacks.current.onBurst &&
        !outside.current &&
        !event.isUndoing &&
        !event.isRedoing &&
        !event.isFlush &&
        event.changes.some((change) => change.text.length > BURST_CHARACTERS)
      )
        callbacks.current.onBurst();
      const text = model.getValue();
      echoes.current = [...echoes.current.slice(-30), text];
      callbacks.current.onChange(text);
    });
    const cursor = instance.onDidChangeCursorPosition((event) =>
      callbacks.current.onCursor?.(event.position.lineNumber),
    );
    // A click on a keyword or a boilerplate line, with nothing selected, explains it.
    const clicks = instance.onMouseUp((event) => {
      const explain = callbacks.current.onExplain;
      const model = instance.getModel();
      if (!explain || !model) return;
      const position = event.target.position;
      if (event.target.type !== monaco.editor.MouseTargetType.CONTENT_TEXT || !position) return;
      if (!instance.getSelection()?.isEmpty()) return;
      const word = model.getWordAtPosition(position);
      const found = explainAt(
        model.getLanguageId(),
        model.getLineContent(position.lineNumber),
        word?.word ?? null,
      );
      explain(found ? { ...found, line: position.lineNumber } : null);
    });
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () =>
      callbacks.current.onRun?.(),
    );
    // Pasting and dropping text are caught before Monaco sees them, wherever they're off.
    const blockPaste = (event: Event) => {
      if (!callbacks.current.onPasteBlocked) return;
      event.preventDefault();
      event.stopPropagation();
      callbacks.current.onPasteBlocked(event.type === "drop" ? "drop" : "paste");
    };
    element.addEventListener("paste", blockPaste, true);
    element.addEventListener("drop", blockPaste, true);
    return () => {
      element.removeEventListener("paste", blockPaste, true);
      element.removeEventListener("drop", blockPaste, true);
      changes.dispose();
      cursor.dispose();
      clicks.dispose();
      for (const model of monaco.editor.getModels()) model.dispose();
      instance.dispose();
      editor.current = null;
    };
  }, [monaco]);

  // Show the file's model, creating it the first time.
  useEffect(() => {
    const instance = editor.current;
    if (!instance) return;
    const uri = monaco.Uri.parse(`file:///${file}`);
    const model =
      monaco.editor.getModel(uri) ?? monaco.editor.createModel(value, languageOf(file), uri);
    if (instance.getModel() !== model) instance.setModel(model);
    // Changes from outside (a new lesson, Witty's edit) replace the text as one undoable step.
    if (model.getValue() !== value && !echoes.current.includes(value)) {
      echoes.current = [];
      outside.current = true;
      model.pushEditOperations([], [{ range: model.getFullModelRange(), text: value }], () => null);
      outside.current = false;
    }
  }, [monaco, file, value]);

  // Ghost text follows the model: on for a lesson's files, off everywhere else.
  useEffect(() => {
    const model = editor.current?.getModel();
    if (!model) return;
    api.setGhost(model, ghost ?? null);
    editor.current?.updateOptions({ inlineSuggest: { enabled: Boolean(ghost) } });
  }, [api, ghost, file]);

  useEffect(() => {
    editor.current?.updateOptions({
      readOnly,
      fontSize,
      contextmenu: !onPasteBlocked,
      dropIntoEditor: { enabled: !onPasteBlocked },
      pasteAs: { enabled: !onPasteBlocked },
    });
  }, [readOnly, fontSize, onPasteBlocked]);

  useEffect(() => {
    api.applyTheme(theme === "dark");
  }, [api, theme]);

  useEffect(() => {
    const classes = {
      focus: "editor-line-focus",
      witty: "editor-line-witty",
      error: "editor-line-error",
    } as const;
    decorations.current?.set(
      marks
        .filter((mark) => mark.file === file)
        .flatMap((mark) =>
          mark.lines.map((line) => ({
            range: new monaco.Range(line, 1, line, 1),
            options: {
              isWholeLine: true,
              className: classes[mark.tone],
              linesDecorationsClassName: `${classes[mark.tone]}-gutter`,
            },
          })),
        ),
    );
  }, [monaco, marks, file]);

  useEffect(() => {
    if (reveal) editor.current?.revealLineInCenterIfOutsideViewport(reveal.line);
  }, [reveal]);

  // "nokey": the flowchart canvas beside it ignores keys typed here (Backspace, Space).
  return <div ref={host} className="nokey h-full min-h-0 w-full" data-editor="monaco" />;
}
