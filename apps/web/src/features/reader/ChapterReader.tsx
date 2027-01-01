import type { Block, CourseId, Files, Flowchart } from "@witness/shared";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { HindiNote, type HindiSections } from "@/features/hindi/HindiNote";
import type { ServerRun } from "@/features/python/PyCell";
import { LessonBlocks } from "@/features/workspace/blocks/LessonBlocks";
import { RichText } from "@/features/workspace/blocks/RichText";

/** One part of a chapter: a lesson, as a section of the book. */
export type Section = {
  id: string;
  title: string;
  /** Such as "Easy start"; none for the chapter itself. */
  kind?: string | undefined;
  blocks: Block[];
  done: boolean;
};

type Props = {
  /** The module's number, for "Chapter 3" and "3.2". */
  number: number;
  title: string;
  summary: string;
  /** Where this chapter is, above its title. */
  crumbs: ReactNode;
  /** Null while the text loads. */
  sections: Section[] | null;
  /** The section the address names: the page opens there. */
  start: string;
  onRead: (id: string) => Promise<void>;
  onTry?: ((files: Files, flowchart?: Flowchart) => void) | undefined;
  serverRun?: ServerRun | undefined;
  inlinePython?: boolean | undefined;
  /** What comes after the reading: the lab, the questions and the tasks. */
  after?: ReactNode;
  finish: { label: string; go: () => void };
  /** The element that scrolls, when that isn't the page. */
  scroller?: RefObject<HTMLElement | null> | undefined;
  /** The module whose main idea can be read in Hindi. */
  hindi?: { course: CourseId; module: string } | undefined;
  /** Shown under the contents: the module's other parts. */
  beside?: ReactNode;
};

const wordsIn = (blocks: Block[]) =>
  blocks.reduce(
    (sum, block) =>
      sum + (block.type === "code" ? 0 : JSON.stringify(block).split(/\s+/).filter(Boolean).length),
    0,
  );
const drawn = new Set([
  "diagram",
  "picture",
  "figure",
  "flowchart",
  "plot",
  "gantt",
  "sequence",
  "layers",
  "fields",
]);
const played = new Set(["sim", "play", "lab", "tryit", "network", "board", "terminal"]);

/**
 * A module's theory as one long chapter: its contents on the left, every section under the other,
 * and what to do next at its end. Sections are ticked one by one, or all with the last button.
 */
export function ChapterReader({
  number,
  title,
  summary,
  crumbs,
  sections,
  start,
  onRead,
  onTry,
  serverRun,
  inlinePython = true,
  after,
  finish,
  scroller,
  hindi,
  beside,
}: Props) {
  const [answered, setAnswered] = useState<Set<string>>(new Set());
  const [active, setActive] = useState(start);
  const [read, setRead] = useState(0);
  const [saving, setSaving] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [inHindi, setInHindi] = useState<HindiSections | null>(null);
  const page = useRef<HTMLElement>(null);
  const loaded = sections !== null;

  const counts = useMemo(() => {
    const blocks = (sections ?? []).flatMap((section) => section.blocks);
    return {
      words: wordsIn(blocks),
      pictures: blocks.filter((block) => drawn.has(block.type)).length,
      tables: blocks.filter((block) => block.type === "table" || block.type === "compare").length,
      plays: blocks.filter((block) => played.has(block.type)).length,
      solved: blocks.filter((block) => block.type === "worked").length,
    };
  }, [sections]);

  const go = useCallback((id: string, smooth = true) => {
    const target = document.getElementById(`section-${id}`);
    if (!target) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: smooth && !still ? "smooth" : "instant", block: "start" });
    target.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, []);

  /** To a heading inside a section, counted from its top. */
  const goInside = (id: string, at: number) => {
    const heading = document.getElementById(`section-${id}`)?.querySelectorAll("[data-h]")[at];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading?.scrollIntoView({ behavior: still ? "instant" : "smooth", block: "start" });
  };

  // The address can name a section in the middle of the chapter: open there, once.
  const opened = useRef(false);
  useEffect(() => {
    if (!loaded || opened.current) return;
    opened.current = true;
    if (sections?.[0]?.id === start) return;
    go(start, false);
    // Programs and drawings above it arrive a moment later and push it down: stay with it until
    // they're in, or until the student moves.
    const text = page.current;
    const target = document.getElementById(`section-${start}`);
    if (!text || !target) return;
    let top = target.getBoundingClientRect().top;
    const growing = new ResizeObserver(() => {
      const now = target.getBoundingClientRect().top;
      if (Math.abs(now - top) > 1) target.scrollIntoView({ behavior: "instant", block: "start" });
      top = target.getBoundingClientRect().top;
    });
    const leave = () => {
      growing.disconnect();
      window.clearTimeout(late);
      for (const moved of ["wheel", "touchstart", "pointerdown", "keydown"])
        window.removeEventListener(moved, leave);
    };
    const late = window.setTimeout(leave, 5000);
    for (const moved of ["wheel", "touchstart", "pointerdown", "keydown"])
      window.addEventListener(moved, leave, { passive: true });
    growing.observe(text);
  }, [loaded, sections, start, go]);

  // Which section is being read, and how far the whole chapter is.
  useEffect(() => {
    if (!loaded) return;
    const target: HTMLElement | Window = scroller?.current ?? window;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = page.current?.getBoundingClientRect();
      if (!box) return;
      const top = scroller?.current?.getBoundingClientRect().top ?? 0;
      const seen = scroller?.current?.clientHeight ?? window.innerHeight;
      setRead(Math.min(1, Math.max(0, (top - box.top) / Math.max(1, box.height - seen))));
      const heads = [...(page.current?.querySelectorAll<HTMLElement>("[data-section]") ?? [])];
      const now = heads.filter((head) => head.getBoundingClientRect().top - top < 160).at(-1);
      if (now?.dataset.section) setActive(now.dataset.section);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      target.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [loaded, scroller]);

  const mark = async (ids: string[], then?: () => void) => {
    setSaving(ids.at(-1) ?? null);
    setFailed(false);
    try {
      for (const id of ids) await onRead(id);
      then?.();
    } catch {
      setFailed(true);
    } finally {
      setSaving(null);
    }
  };

  const contents = (sections ?? []).map((section, i) => (
    <li key={section.id}>
      <a
        href={`#section-${section.id}`}
        aria-current={active === section.id ? "true" : undefined}
        onClick={(event) => {
          event.preventDefault();
          go(section.id);
        }}
        className={`grid grid-cols-[2.25rem_minmax(0,1fr)_1rem] items-baseline gap-1 rounded-lg px-2 py-1.5 text-[0.875rem] leading-snug transition-colors ${
          active === section.id
            ? "bg-signal-soft font-semibold text-ink"
            : "text-muted hover:bg-surface hover:text-ink"
        }`}
      >
        <span className="font-mono text-[0.75rem] tabular-nums">
          {number}.{i + 1}
        </span>
        <span className="min-w-0 break-words">{section.title}</span>
        {section.done && (
          <span className="text-success" title="Read">
            <Tick />
            <span className="sr-only">Read</span>
          </span>
        )}
      </a>
      {(active === section.id || sections?.length === 1) && (
        <ol className="mt-0.5 mb-1.5 ml-[2.75rem] grid gap-0.5 border-l border-line">
          {section.blocks
            .filter((block) => block.type === "h")
            .map((block, at) => (
              <li key={`${String(at)}-${block.text}`}>
                <button
                  type="button"
                  onClick={() => goInside(section.id, at)}
                  className="-ml-px w-full border-l border-transparent py-1 pl-3 text-left text-[0.8125rem] leading-snug text-muted transition-colors hover:border-signal hover:text-ink"
                >
                  <RichText text={block.text} />
                </button>
              </li>
            ))}
        </ol>
      )}
    </li>
  ));

  return (
    <div className="grid min-w-0 gap-8 lg:grid-cols-[15.5rem_minmax(0,1fr)] xl:gap-12">
      <aside aria-label="Contents" className="hidden min-w-0 lg:block">
        <div
          className={`sticky ${scroller ? "top-0" : "top-20"} grid max-h-[calc(100dvh-6rem)] gap-5 overflow-y-auto pr-1 pb-4`}
        >
          <nav aria-label="In this chapter" className="grid gap-2">
            <p className="px-2 text-[0.8125rem] font-semibold text-ink">In this chapter</p>
            <div className="mx-2 h-1 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-signal"
                style={{ width: `${String(Math.round(read * 100))}%` }}
              />
            </div>
            <ol className="grid gap-0.5">{contents}</ol>
          </nav>
          {beside}
        </div>
      </aside>

      <article ref={page} className="min-w-0">
        <nav aria-label="Where you are" className="mb-4 min-w-0 text-[0.8125rem] text-muted">
          {crumbs}
        </nav>
        <header className="ai-rise border-b border-line pb-7">
          <p className="text-[0.9375rem] font-semibold text-signal-strong">Chapter {number}</p>
          <h1
            tabIndex={-1}
            data-view-heading
            id="lesson-title"
            className="mt-1 text-[2rem] leading-[1.12] font-semibold tracking-[-0.025em] text-balance break-words outline-none sm:text-[2.75rem]"
          >
            {title}
          </h1>
          <p className="mt-3 max-w-[44rem] text-[1.0625rem] leading-relaxed text-muted">
            {summary}
          </p>
          {loaded && (
            <dl className="mt-5 flex flex-wrap gap-x-7 gap-y-2 text-[0.875rem]">
              {[
                ["Reading", `${String(Math.max(1, Math.round(counts.words / 150)))} min`],
                ["Words", counts.words.toLocaleString("en-IN")],
                ["Pictures and flowcharts", String(counts.pictures)],
                ["Tables", String(counts.tables)],
                ["Solved examples", String(counts.solved)],
                ["Things to run", String(counts.plays)],
              ]
                .filter(([, value]) => value !== "0")
                .map(([name, value]) => (
                  <div key={name} className="flex items-baseline gap-1.5">
                    <dd className="font-semibold text-ink tabular-nums">{value}</dd>
                    <dt className="text-muted">{name}</dt>
                  </div>
                ))}
            </dl>
          )}
          {hindi && (
            <HindiNote key={hindi.module} {...hindi} sections={sections} onSections={setInHindi} />
          )}
          {loaded && (
            <details className="mt-5 rounded-xl border border-line lg:hidden">
              <summary className="cursor-pointer px-3 py-2.5 text-[0.9375rem] font-semibold">
                In this chapter
              </summary>
              <ol className="grid gap-0.5 p-1.5 pt-0">{contents}</ol>
            </details>
          )}
        </header>

        {sections ? (
          <>
            {sections.map((section, i) => (
              <section
                key={section.id}
                id={`section-${section.id}`}
                data-section={section.id}
                aria-labelledby={`head-${section.id}`}
                className="book min-w-0 scroll-mt-20 border-b border-line py-9 last-of-type:border-b-0"
              >
                {section.kind && (
                  <p className="mb-1 text-[0.8125rem] font-medium text-muted">{section.kind}</p>
                )}
                <h2
                  id={`head-${section.id}`}
                  tabIndex={-1}
                  className="mb-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 text-[1.5rem] leading-tight font-semibold tracking-[-0.015em] outline-none sm:text-[1.75rem]"
                >
                  <span className="text-muted tabular-nums">
                    {number}.{i + 1}
                  </span>
                  <span className="min-w-0 break-words">{section.title}</span>
                </h2>
                <div className="max-w-[50rem]" lang={inHindi?.[section.id] ? "hi" : undefined}>
                  <LessonBlocks
                    blocks={inHindi?.[section.id] ?? section.blocks}
                    answered={answered}
                    onAnswered={(check) => setAnswered((set) => new Set(set).add(check))}
                    onTry={onTry ?? (() => undefined)}
                    inlinePython={inlinePython}
                    serverRun={serverRun}
                  />
                  <button
                    type="button"
                    disabled={section.done || saving !== null}
                    onClick={() => void mark([section.id])}
                    className="mt-7 inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong px-3 text-[0.875rem] font-medium text-ink transition-colors hover:border-ink disabled:border-line disabled:text-muted"
                  >
                    {section.done && <Tick />}
                    {section.done
                      ? "Section read"
                      : saving === section.id
                        ? "Saving…"
                        : `Mark ${String(number)}.${String(i + 1)} as read`}
                  </button>
                </div>
              </section>
            ))}
            {after}
            <footer className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
              <button
                type="button"
                disabled={saving !== null}
                onClick={() =>
                  void mark(
                    sections.filter((section) => !section.done).map((section) => section.id),
                    finish.go,
                  )
                }
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-5 py-2 text-left text-[0.9375rem] font-semibold text-canvas transition-colors hover:bg-ink/85 disabled:opacity-60"
              >
                {sections.every((section) => section.done) ? "Continue" : "Finish the chapter"}
              </button>
              <span aria-live="polite" className="min-w-0 text-[0.875rem] text-muted">
                {failed ? "Couldn't save. Try again." : `Next: ${finish.label}`}
              </span>
            </footer>
          </>
        ) : (
          <div aria-live="polite" className="grid gap-3 py-8">
            <span className="sr-only">Opening the chapter…</span>
            <div className="h-8 w-2/3 animate-pulse rounded-lg bg-surface" />
            <div className="h-44 animate-pulse rounded-xl bg-surface" />
            <div className="h-24 animate-pulse rounded-xl bg-surface" />
          </div>
        )}
      </article>
    </div>
  );
}

const Tick = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    className="inline size-3.5"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m3 8.5 3.2 3.2L13 5" />
  </svg>
);
