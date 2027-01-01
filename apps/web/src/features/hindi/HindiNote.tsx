import type { Block, CourseId } from "@witness/shared";
import { useEffect, useRef, useState } from "react";
import { canSpeak, speak, stopSpeaking } from "@/features/workspace/coach/voice";
import { defaultAuthConfig } from "@/features/auth/auth";
import {
  blocksInHindi,
  canTranslate,
  hindiServer,
  openTranslator,
  type HindiServer,
} from "./translate";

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
  const [server, setServer] = useState<HindiServer | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const [whole, setWhole] = useState<"off" | "working" | "on">("off");
  const [news, setNews] = useState("");
  // Another chapter, or a change of mind, ends the translation under way.
  const turn = useRef(0);

  useEffect(
    () => () => {
      turn.current++;
      stopSpeaking();
      player.current?.pause();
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
    void hindiServer(defaultAuthConfig).then((found) => live && setServer(found));
    return () => {
      live = false;
    };
  }, [open, text, course, module]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    setFailed(false);
    if (!next) {
      quiet();
      backToEnglish();
    }
    try {
      if (next) localStorage.setItem(KEY, "1");
      else localStorage.removeItem(KEY);
    } catch {
      // Without storage the choice lasts for this chapter.
    }
  };
  const quiet = () => {
    stopSpeaking();
    player.current?.pause();
    setSpeaking(false);
  };
  /** In the server's natural voice where there is one, else in the browser's own. */
  const listen = async () => {
    if (!text) return;
    setSpeaking(true);
    const over = () => setSpeaking(false);
    if (server?.speech) {
      try {
        const url = URL.createObjectURL(await server.audio(module));
        const audio = new Audio(url);
        player.current = audio;
        audio.onended = audio.onpause = () => {
          URL.revokeObjectURL(url);
          over();
        };
        await audio.play();
        return;
      } catch {
        // The browser's own voice, then.
      }
    }
    if (canSpeak()) speak(text, "hi-IN", over);
    else over();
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
      // The browser's own translator costs nobody anything, so it goes first.
      const translator = able
        ? await openTranslator((share) => {
            if (!over()) setNews(`Downloading Hindi once: ${String(Math.round(share * 100))}%`);
          })
        : null;
      const done: Record<string, Block[]> = {};
      for (const [i, section] of sections.entries()) {
        if (over()) return translator?.destroy?.();
        setNews(`Translating part ${String(i + 1)} of ${String(sections.length)}…`);
        done[section.id] = translator
          ? await blocksInHindi(section.blocks, translator)
          : ((await server?.blocks(section.id)) ?? section.blocks);
        if (over()) return translator?.destroy?.();
        onSections({ ...done });
      }
      translator?.destroy?.();
      setWhole("on");
      setNews(
        `Translated by ${able ? "your browser" : "a machine"}. Programs, formulas and questions stay in English.`,
      );
    } catch {
      if (over()) return;
      backToEnglish();
      setNews("This chapter couldn't be translated. Try again in a while.");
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
            {text && (server?.speech || canSpeak()) && (
              <button
                type="button"
                className={button}
                onClick={() => {
                  if (speaking) quiet();
                  else void listen();
                }}
              >
                {speaking ? "Stop" : "Listen"}
              </button>
            )}
            {(able || server?.lessons) && sections && whole === "off" && (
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
