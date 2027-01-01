import { lazy, Suspense, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import type { LearnSource } from "@/features/workspace/source";
import { ViewHead } from "../desk/parts";
import { primaryButton, quietButton } from "../desk/styles";
import { loadSheets, loadVivas } from "./store";

const LabShelf = lazy(() => import("./LabShelf").then((m) => ({ default: m.LabShelf })));
const MarksView = lazy(() => import("./MarksView").then((m) => ({ default: m.MarksView })));
const ProjectShelf = lazy(() =>
  import("./ProjectShelf").then((m) => ({ default: m.ProjectShelf })),
);
const VivaView = lazy(() => import("./VivaView").then((m) => ({ default: m.VivaView })));

export const COLLEGE_PARTS = ["labs", "marks", "project", "viva"] as const;
export type CollegePart = (typeof COLLEGE_PARTS)[number];

/** How the tab talks to the page it's on: every track has its own addresses. */
export type CollegeDesk = {
  source: LearnSource;
  /** `labs`, or `labs_<item>` with something open in it. */
  view: string | undefined;
  href: (view: string | undefined) => string;
  onOpen: (view: string | undefined) => void;
  /** The textbook's lesson, wherever its track is. */
  lessonHref: (course: string, lesson: string) => string;
  /** The page of placement batches. */
  campusHref: (query: string) => string;
};

const TOOLS: { id: CollegePart; title: string; text: string; does: string[]; scene: ReactNode }[] =
  [
    {
      id: "labs",
      title: "Lab work",
      text: "Give Witness your lab sheet. It becomes a lab you can do: the file's parts on one side, your program on the other.",
      does: [
        "Aim to result, one part at a time",
        "Run, test and simulate your program",
        "Your practical file at the end",
      ],
      scene: (
        <>
          <path d="M34 18v22L18 68a6 6 0 0 0 5 9h42a6 6 0 0 0 5-9L54 40V18" />
          <path d="M30 18h28M27 56h34" />
          <circle cx="38" cy="66" r="2.500" className="fill-signal stroke-none" />
          <circle cx="50" cy="63" r="3.500" className="fill-signal stroke-none" />
        </>
      ),
    },
    {
      id: "marks",
      title: "Questions by marks",
      text: "Paste a syllabus or a topic. Get questions of 2, 5, 10 and 15 marks, each with an answer as long as its marks.",
      does: [
        "From your syllabus or your own notes",
        "How to write for each length",
        "Where the marks are given",
      ],
      scene: (
        <>
          <path d="M22 14h44v60H22z" />
          <path d="M30 26h20M30 36h28M30 46h28M30 56h16" />
          <path d="m52 60 5 5 10-12" className="stroke-signal" />
        </>
      ),
    },
    {
      id: "project",
      title: "My project",
      text: "Open the zip of your project in Witness's editor and hear what every line does, in writing and aloud.",
      does: ["Every line explained", "Run and simulate a file", "Change it and take the zip back"],
      scene: (
        <>
          <path d="M14 22h22l6 8h32v40H14z" />
          <path d="m36 44-8 8 8 8M52 44l8 8-8 8" />
          <path d="m47 42-6 20" className="stroke-signal" />
        </>
      ),
    },
    {
      id: "viva",
      title: "Viva",
      text: "Witty is the examiner. It asks about your project or your lab: why this language, why this line, what if.",
      does: [
        "Practice with hints and good answers",
        "Timed and marked, like the real one",
        "Speak or type",
      ],
      scene: (
        <>
          <circle cx="32" cy="30" r="10" />
          <path d="M14 66c2-12 9-18 18-18s16 6 18 18" />
          <path d="M52 18h22v18H62l-6 6v-6h-4z" className="stroke-signal" />
        </>
      ),
    },
  ];

const plain = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** College work on every track: lab sheets, exam answers, projects and vivas. */
export function CollegeTab({ desk }: { desk: CollegeDesk }) {
  const [part, item] = split(desk.view);
  const go = (view: string | undefined) => (event: MouseEvent) => {
    if (!plain(event)) return;
    event.preventDefault();
    desk.onOpen(view);
  };
  if (!part) return <Overview desk={desk} go={go} />;
  return (
    <div className="grid min-w-0 gap-8">
      <nav
        aria-label="Parts of College"
        className="flex min-w-0 gap-6 overflow-x-auto border-b border-line [scrollbar-width:none]"
      >
        {[{ id: undefined, title: "Overview" }, ...TOOLS].map((tool) => (
          <a
            key={tool.title}
            href={desk.href(tool.id)}
            onClick={go(tool.id)}
            aria-current={tool.id === part ? "page" : undefined}
            className="relative -mb-px h-11 shrink-0 content-center border-b-2 border-transparent text-[0.9375rem] font-medium whitespace-nowrap text-muted transition-colors hover:text-ink aria-[current=page]:border-signal aria-[current=page]:text-ink"
          >
            {tool.title}
          </a>
        ))}
      </nav>
      <Suspense
        fallback={
          <div role="status" className="h-80 animate-pulse rounded-2xl bg-surface">
            <span className="sr-only">Opening…</span>
          </div>
        }
      >
        {part === "labs" && <LabShelf desk={desk} item={item} />}
        {part === "marks" && <MarksView desk={desk} />}
        {part === "project" && <ProjectShelf desk={desk} item={item} />}
        {part === "viva" && <VivaView desk={desk} item={item} />}
      </Suspense>
    </div>
  );
}

function split(view: string | undefined): [CollegePart | undefined, string | undefined] {
  const [part, ...rest] = (view ?? "").split("_");
  const known = COLLEGE_PARTS.find((id) => id === part);
  return [known, rest.join("_") || undefined];
}

function Overview({
  desk,
  go,
}: {
  desk: CollegeDesk;
  go: (view: string | undefined) => (event: MouseEvent) => void;
}) {
  const sheet = loadSheets()[0];
  const viva = loadVivas()[0];
  return (
    <div className="grid min-w-0 gap-10">
      <ViewHead
        title="College"
        lead="Your lab file, your exams, your project and your viva, prepared here with your own papers."
      />
      <ul className="grid min-w-0 gap-5 md:grid-cols-2">
        {TOOLS.map((tool, i) => (
          <li key={tool.id} className="min-w-0">
            <a
              href={desk.href(tool.id)}
              onClick={go(tool.id)}
              className="college-card dash-rise group grid h-full min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-5 rounded-3xl border border-line bg-canvas p-5 transition-[border-color,transform] hover:-translate-y-0.5 hover:border-ink sm:p-7"
              style={{ "--dash-delay": `${i * 70}ms` } as CSSProperties}
            >
              <span className="college-scene grid size-20 place-items-center rounded-2xl sm:size-24">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 88 88"
                  className="size-14 sm:size-16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {tool.scene}
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block text-[1.375rem] leading-tight font-semibold tracking-[-0.015em]">
                  {tool.title}
                </span>
                <span className="mt-2 block text-[0.9375rem] text-pretty text-muted">
                  {tool.text}
                </span>
                <span className="mt-4 grid gap-1.5 text-[0.875rem]">
                  {tool.does.map((line) => (
                    <span key={line} className="flex gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 size-1.5 shrink-0 rounded-full bg-signal"
                      />
                      <span className="min-w-0">{line}</span>
                    </span>
                  ))}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <section
        aria-labelledby="college-batch"
        className="flex min-w-0 flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-3xl border border-line bg-surface p-5 sm:p-7"
      >
        <div className="min-w-0 max-w-[40rem]">
          <h2 id="college-batch" className="text-[1.125rem] font-semibold">
            Placement Batch
          </h2>
          <p className="mt-1 text-[0.9375rem] text-pretty text-muted">
            Your placement cell can follow how its batch is preparing. Join with their code, or make
            a batch if you are the placement cell. Nobody sees your code or mock interviews.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={desk.campusHref("?join=")} className={primaryButton}>
            Join with a code
          </a>
          <a href={desk.campusHref("")} className={quietButton}>
            For placement cells
          </a>
        </div>
      </section>
      {(sheet || viva) && (
        <section aria-labelledby="college-last" className="min-w-0">
          <h2 id="college-last" className="text-[1.125rem] font-semibold">
            Where you were
          </h2>
          <ul className="mt-3 grid min-w-0 gap-2">
            {sheet && (
              <li className="min-w-0">
                <a
                  href={desk.href(`labs_${sheet.id}`)}
                  onClick={go(`labs_${sheet.id}`)}
                  className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 rounded-xl border border-line px-4 py-3 hover:border-ink"
                >
                  <span className="min-w-0 font-medium break-words">{sheet.name}</span>
                  <span className="text-[0.8125rem] text-muted">
                    Lab sheet, {sheet.raw.length}{" "}
                    {sheet.raw.length === 1 ? "experiment" : "experiments"}
                  </span>
                </a>
              </li>
            )}
            {viva && (
              <li className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 rounded-xl border border-line px-4 py-3">
                <span className="min-w-0 font-medium break-words">{viva.title}</span>
                <span className="text-[0.8125rem] text-muted">
                  {viva.mode === "real" ? "Timed viva" : "Practice viva"}, {viva.score} of 100
                </span>
              </li>
            )}
          </ul>
        </section>
      )}
    </div>
  );
}
