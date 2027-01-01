import { languageOf, type FilePath } from "@witness/shared";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type * as MonacoSetup from "./monaco-setup";
import { explainAt, explainWord } from "@witness/content";
import { readAppliedTheme, subscribeToTheme } from "@/lib/theme";
import { codeFont, familyOf, loadCodeFont, useCodeFont } from "./font-state";
import { useSaver } from "@/lib/saver";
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
  /** Resting the pointer on a word for two seconds explains it in a card beside it. */
  onHoverExplain?: ((hover: HoverExplain | null) => void) | undefined;
};

export type Explained = { title: string; meaning: string; line: number };

/** How long the pointer rests on a word before its meaning shows. */
export const HOVER_DWELL_MS = 2000;
/** When the ring that counts down to the card appears. */
const HOVER_RING_MS = 450;

/**
 * The hover card's state: a ring filling at the word while the pointer rests, then the meaning.
 * Positions are in pixels from the editor's top-left corner.
 */
export type HoverExplain =
  | { phase: "waiting"; x: number; y: number; height: number; remainingMs: number }
  | {
      phase: "shown";
      x: number;
      y: number;
      height: number;
      found: Explained & { kind: "keyword" | "yours" | "line" | "error" };
    };

/** One change that adds more than this many characters isn't typing. */
const BURST_CHARACTERS = 150;

/** Editors on the page now. A split view has two. */
let openEditors = 0;

let loading: Promise<Monaco> | null = null;
/** Monaco loads once, on first use; until then (or if it can't) the plain editor stands in. */
const loadMonaco = () =>
  (loading ??= import("./monaco-setup").then(async (loaded) => {
    // The plain editor stays until every language's bracket rules are in (see languagesReady).
    await Promise.all([loaded.languagesReady, loadCodeFont(codeFont())]);
    return loaded;
  }));

/** Python, Java and C# indent by four; the languages of the web by two. */
const indentOf = (file: FilePath) => (/\.(py|java|cs|go)$/i.test(file) ? 4 : 2);

const getServerTheme = () => "light" as const;

/** The code editor: Monaco once loaded, the plain editor before then and if it fails. */
export function CodeEditor(props: Props) {
  const [api, setApi] = useState<Monaco | null>(null);
  const [failed, setFailed] = useState(false);
  const saver = useSaver();
  const [asked, setAsked] = useState(false);
  // Downloaded already, it costs nothing more.
  const waits = saver && !asked && !loading;

  useEffect(() => {
    if (waits) return;
    let live = true;
    loadMonaco().then(
      (loaded) => live && setApi(loaded),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [waits]);

  if (!api || failed) {
    const plain = (
      <PlainEditor
        value={props.value}
        onChange={props.onChange}
        label={`${props.file} editor`}
        readOnly={props.readOnly}
        fontSize={props.fontSize}
        indent={indentOf(props.file)}
        onPasteBlocked={props.onPasteBlocked}
        onBurst={props.onBurst}
      />
    );
    if (!waits) return plain;
    return (
      <div className="relative h-full min-h-0">
        {plain}
        <button
          type="button"
          onClick={() => setAsked(true)}
          className="absolute right-3 bottom-3 z-10 h-8 rounded-md border border-line-strong bg-canvas px-2.5 text-[0.75rem] font-medium text-muted hover:text-ink"
        >
          Load the full editor (1 MB)
        </button>
      </div>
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
  onHoverExplain,
}: Props & { api: Monaco }) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<Editor | null>(null);
  const decorations = useRef<ReturnType<Editor["createDecorationsCollection"]> | null>(null);
  // What the editor itself reported recently. React hands these back as `value` a moment later,
  // possibly after more typing; they're echoes, not changes from outside, and must not be applied.
  const echoes = useRef<string[]>([]);
  const callbacks = useRef({
    onChange,
    onPasteBlocked,
    onBurst,
    onRun,
    onCursor,
    onExplain,
    onHoverExplain,
  });
  /** Set while the app itself puts text in (a new lesson, Witty's edit): not the student's doing. */
  const outside = useRef(false);
  // Monaco's listeners are set up once; they read the latest callbacks from here.
  useLayoutEffect(() => {
    callbacks.current = {
      onChange,
      onPasteBlocked,
      onBurst,
      onRun,
      onCursor,
      onExplain,
      onHoverExplain,
    };
  });
  const theme = useSyncExternalStore(subscribeToTheme, readAppliedTheme, getServerTheme);
  const font = useCodeFont();
  const { monaco } = api;

  // One editor for the column; each file is its own model, so undo history stays per file.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    openEditors += 1;
    const instance = monaco.editor.create(element, {
      automaticLayout: true,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontLigatures: false,
      letterSpacing: 0.2,
      tabSize: 2,
      wordWrap: "off",
      renderLineHighlight: "line",
      smoothScrolling: true,
      lineDecorationsWidth: 16,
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
    // Resting on a word: a ring appears, fills for two seconds, then the meaning shows. Moving to
    // another word, typing, scrolling or leaving starts over.
    let hoverKey = "";
    let ringTimer: number | undefined;
    let showTimer: number | undefined;
    const stopHover = () => {
      window.clearTimeout(ringTimer);
      window.clearTimeout(showTimer);
      if (hoverKey) callbacks.current.onHoverExplain?.(null);
      hoverKey = "";
    };
    const moves = instance.onMouseMove((event) => {
      const report = callbacks.current.onHoverExplain;
      const model = instance.getModel();
      const position = event.target.position;
      if (!report || !model || !position) return stopHover();
      if (event.target.type !== monaco.editor.MouseTargetType.CONTENT_TEXT) return stopHover();
      const word = model.getWordAtPosition(position);
      if (!word) return stopHover();
      const key = `${model.uri.toString()}:${position.lineNumber}:${word.startColumn}`;
      if (key === hoverKey) return;
      stopHover();
      hoverKey = key;
      const at = instance.getScrolledVisiblePosition({
        lineNumber: position.lineNumber,
        column: word.startColumn,
      });
      if (!at) return;
      const place = { x: at.left, y: at.top, height: at.height };
      ringTimer = window.setTimeout(() => {
        if (hoverKey === key)
          report({ phase: "waiting", ...place, remainingMs: HOVER_DWELL_MS - HOVER_RING_MS });
      }, HOVER_RING_MS);
      showTimer = window.setTimeout(() => {
        if (hoverKey !== key) return;
        // A problem Monaco found at the word comes first: the card says it plainly.
        const marker = monaco.editor
          .getModelMarkers({ resource: model.uri })
          .find(
            (entry) =>
              entry.severity >= monaco.MarkerSeverity.Warning &&
              entry.startLineNumber <= position.lineNumber &&
              entry.endLineNumber >= position.lineNumber &&
              (entry.startLineNumber < position.lineNumber ||
                entry.startColumn <= word.endColumn) &&
              (entry.endLineNumber > position.lineNumber || entry.endColumn >= word.startColumn),
          );
        if (marker) {
          report({
            phase: "shown",
            ...place,
            found: {
              title: `Problem on line ${marker.startLineNumber}`,
              meaning: marker.message,
              kind: "error",
              line: position.lineNumber,
            },
          });
          return;
        }
        const found = explainWord(
          model.getLanguageId(),
          model.getValue(),
          position.lineNumber,
          word.word,
        );
        if (!found) {
          report(null);
          return;
        }
        report({ phase: "shown", ...place, found: { ...found, line: position.lineNumber } });
      }, HOVER_DWELL_MS);
    });
    const leaves = instance.onMouseLeave(stopHover);
    const scrolls = instance.onDidScrollChange(stopHover);
    const types = instance.onKeyDown(stopHover);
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
      moves.dispose();
      leaves.dispose();
      scrolls.dispose();
      types.dispose();
      stopHover();
      openEditors -= 1;
      // Two editors side by side share each file's model: the last one to close clears them.
      if (openEditors === 0) for (const model of monaco.editor.getModels()) model.dispose();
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
    if (instance.getModel() !== model) {
      model.updateOptions({ tabSize: indentOf(file), insertSpaces: !/\.go$/i.test(file) });
      instance.setModel(model);
    }
    // Changes from outside (a new lesson, Witty's edit) replace the text as one undoable step.
    if (model.getValue() !== value && !echoes.current.includes(value)) {
      echoes.current = [];
      outside.current = true;
      model.pushEditOperations([], [{ range: model.getFullModelRange(), text: value }], () => null);
      outside.current = false;
    }
  }, [monaco, file, value]);

  // Notes and READMEs wrap, so a ticket reads without scrolling sideways; code never wraps.
  useEffect(() => {
    editor.current?.updateOptions({ wordWrap: /\.(md|markdown|txt)$/i.test(file) ? "on" : "off" });
  }, [file]);

  // Ghost text follows the model: on for a lesson's files, off everywhere else.
  useEffect(() => {
    const model = editor.current?.getModel();
    if (!model) return;
    api.setGhost(model, ghost ?? null);
    editor.current?.updateOptions({ inlineSuggest: { enabled: Boolean(ghost) } });
    // Monaco starts this part a moment later; asking for it now lets the first line have a ghost.
    if (ghost) editor.current?.getContribution("editor.contrib.inlineCompletionsController");
  }, [api, ghost, file]);

  // Our own card explains words after a rest, so Monaco's instant hover stays out of the way.
  const hoverCards = Boolean(onHoverExplain);
  useEffect(() => {
    editor.current?.updateOptions({ hover: { enabled: !hoverCards } });
  }, [hoverCards]);

  useEffect(() => {
    editor.current?.updateOptions({
      readOnly,
      fontSize,
      lineHeight: Math.round(fontSize * 1.65),
      contextmenu: !onPasteBlocked,
      dropIntoEditor: { enabled: !onPasteBlocked },
      pasteAs: { enabled: !onPasteBlocked },
    });
  }, [readOnly, fontSize, onPasteBlocked]);

  // Monaco measures letters once; a font that arrives later needs a second look.
  useEffect(() => {
    editor.current?.updateOptions({ fontFamily: familyOf(font) });
    let live = true;
    void loadCodeFont(font).then(() => live && monaco.editor.remeasureFonts());
    return () => {
      live = false;
    };
  }, [monaco, font]);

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
