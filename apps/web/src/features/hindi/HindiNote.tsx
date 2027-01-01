import type { Block, CourseId } from "@witness/shared";
import { useEffect, useRef, useState } from "react";
import { canSpeak, speak, stopSpeaking } from "@/features/workspace/coach/voice";
import { blocksInHindi, canTranslate, openTranslator } from "./translate";

const KEY = "witness-hindi";
const wanted = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/** Sections by id, as far as they've been translated. */
export type HindiSections = Readonly<Record<string, Block[]>>;

const button =
  "inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.875rem] font-medium transition-colors hover:border-ink disabled:opacity-60";

/**
 * The chapter's main idea in Hindi, written by hand, to read or to hear. Where the browser can
 * translate by itself, the whole chapter too. Once opened it opens with every chapter.
 */
export function HindiNote({
  course,
  module,
  sections,
  onSections,
}: {
  course: CourseId;
  module: string;
  sections: { id: string; blocks: Block[] }[] | null;
  /** The chapter's text in Hindi, as it's translated; null for the English one. */
  onSections: (sections: HindiSections | null) => void;
}) {
  const [open, setOpen] = useState(wanted);
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [able, setAble] = useState(false);
  const [whole, setWhole] = useState<"off" | "working" | "on">("off");
  const [news, setNews] = useState("");
  // Another chapter, or a change of mind, ends the translation under way.
  const turn = useRef(0);

  useEffect(
    () => () => {
      turn.current++;
      stopSpeaking();
    },
    [],
  );
  useEffect(() => {
    if (!open || text) return;
    let live = true;
    import("@witness/content/hindi")
      .then(({ hindiFor }) => hindiFor(course, module))
      .then(
        (found) => live && (found ? setText(found) : setFailed(true)),
        () => live && setFailed(true),
      );
    void canTranslate().then((can) => live && setAble(can));
    return () => {
      live = false;
    };
  }, [open, text, course, module]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    setFailed(false);
    if (!next) {
      stopSpeaking();
      setSpeaking(false);
      backToEnglish();
    }
    try {
      if (next) localStorage.setItem(KEY, "1");
      else localStorage.removeItem(KEY);
    } catch {
      // Without storage the choice lasts for this chapter.
    }
  };
  const backToEnglish = () => {
    turn.current++;
    setWhole("off");
    setNews("");
    onSections(null);
  };
  const translate = async () => {
    if (!sections) return;
    const mine = ++turn.current;
    const over = () => mine !== turn.current;
    setWhole("working");
    setNews("Getting ready…");
    try {
      const translator = await openTranslator((share) => {
        if (!over()) setNews(`Downloading Hindi once: ${String(Math.round(share * 100))}%`);
      });
      const done: Record<string, Block[]> = {};
      for (const [i, section] of sections.entries()) {
        if (over()) return translator.destroy?.();
        setNews(`Translating part ${String(i + 1)} of ${String(sections.length)}…`);
        done[section.id] = await blocksInHindi(section.blocks, translator);
        if (over()) return translator.destroy?.();
        onSections({ ...done });
      }
      translator.destroy?.();
      setWhole("on");
      setNews("Translated by your browser. Programs, formulas and questions stay in English.");
    } catch {
      if (over()) return;
      backToEnglish();
      setNews("Your browser couldn't translate this chapter. Try again in a while.");
    }
  };

  return (
    <div className="mt-5 min-w-0">
      <button type="button" aria-expanded={open} onClick={toggle} className={button}>
        <span lang="hi" className="text-[1rem] leading-none">
          हिन्दी
        </span>
        {open ? "Close Hindi" : "Explain in Hindi"}
      </button>
      {open && (
        <section
          aria-label="The main idea in Hindi"
          className="mt-3 max-w-[46rem] rounded-2xl border border-line bg-surface p-4 sm:p-5"
        >
          {text ? (
            <p lang="hi" className="text-[1.0625rem] leading-[1.85] text-pretty break-words">
              {text}
            </p>
          ) : (
            <p role="status" className="text-[0.9375rem] text-muted">
              {failed ? "The Hindi note didn't load. Check your connection." : "Opening…"}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2 empty:hidden">
            {text && canSpeak() && (
              <button
                type="button"
                className={button}
                onClick={() => {
                  if (speaking) stopSpeaking();
                  else speak(text, "hi-IN", () => setSpeaking(false));
                  setSpeaking(!speaking);
                }}
              >
                {speaking ? "Stop" : "Listen"}
              </button>
            )}
            {able && sections && whole === "off" && (
              <button type="button" className={button} onClick={() => void translate()}>
                Whole chapter in Hindi
              </button>
            )}
            {whole !== "off" && (
              <button type="button" className={button} onClick={backToEnglish}>
                Back to English
              </button>
            )}
          </div>
          <p role="status" className="mt-2 text-[0.8125rem] text-muted empty:hidden">
            {news}
          </p>
        </section>
      )}
    </div>
  );
}
