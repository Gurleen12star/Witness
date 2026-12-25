import {
  PAPER_STYLES,
  markHand,
  paper,
  type Paper,
  type PaperItem,
  type PaperStyle,
  type PaperStyleId,
} from "@witness/content/drills";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Ring } from "@/features/dashboard/parts";
import { ChoiceCard, HandCard, HandSteps } from "./DrillParts";
import { loadDrills, notePaper } from "./drills-store";
import type { DeskRoute } from "./model";
import { Arrow, DoneMark, ViewHead } from "./parts";
import { Go } from "./RolePathView";
import { primaryButton, quietButton } from "./styles";

const isStyle = (id: string): id is PaperStyleId => PAPER_STYLES.some((style) => style.id === id);

/** Timed papers, in the style of a test or on one subject. Paper 7 is the same paper for everyone who opens it. */
export function PapersView({
  open,
  onNavigate,
}: {
  open: string | undefined;
  onNavigate: (route: DeskRoute) => void;
}) {
  const [style, number] = (open ?? "").split("-");
  const found = style && isStyle(style) ? paper(style, Number(number)) : null;
  if (found) return <TakePaper key={open} sheet={found} onNavigate={onNavigate} />;
  return <Shelf onNavigate={onNavigate} />;
}

function Shelf({ onNavigate }: { onNavigate: (route: DeskRoute) => void }) {
  const [notes] = useState(loadDrills);
  return (
    <div className="grid min-w-0 gap-10">
      <ViewHead
        title="Papers"
        lead="A mix of drills against the clock, in the style of the test you're facing. Each number is one fixed paper, so you can take it again and compare it with a friend."
      />
      {GROUPS.map((group) => (
        <section key={group.id} aria-labelledby={group.id} className="grid min-w-0 gap-5">
          <HoverHeading id={group.id} className="text-[1.25rem] font-semibold">
            {group.title}
          </HoverHeading>
          <div
            className={`grid min-w-0 gap-5 ${group.id === "one-subject" ? "xl:grid-cols-2" : ""}`}
          >
            {group.styles.map((style, i) => (
              <StyleCard
                key={style.id}
                style={style}
                index={i}
                notes={notes}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

const GROUPS: { id: string; title: string; styles: PaperStyle[] }[] = [
  {
    id: "like-a-test",
    title: "Like the Real Test",
    styles: PAPER_STYLES.filter((style) => !("topics" in style)),
  },
  {
    id: "one-subject",
    title: "On One Subject",
    styles: PAPER_STYLES.filter((style) => "topics" in style),
  },
];

/** One style: how long it is, the next paper to take, and every number with its best result. */
function StyleCard({
  style,
  index,
  notes,
  onNavigate,
}: {
  style: PaperStyle;
  index: number;
  notes: ReturnType<typeof loadDrills>;
  onNavigate: (route: DeskRoute) => void;
}) {
  const taken = Object.keys(notes.papers).filter((id) => id.startsWith(`${style.id}-`));
  const size = Object.values(style.mix).reduce<number>((sum, n) => sum + n, 0);
  const next = Array.from({ length: style.papers }, (_, i) => i + 1).find(
    (n) => !notes.papers[`${style.id}-${n}`],
  );
  return (
    <section
      aria-labelledby={`style-${style.id}`}
      className="dash-rise grid min-w-0 content-start gap-5 rounded-2xl border border-line bg-canvas p-5 sm:p-6"
      style={{ "--dash-delay": `${index * 70}ms` } as CSSProperties}
    >
      <div className="flex min-w-0 flex-col items-start justify-between gap-4 sm:flex-row">
        <div className="min-w-0 max-w-[56ch]">
          <HoverHeading as="h3" id={`style-${style.id}`} className="text-[1.375rem] font-semibold">
            {style.title}
          </HoverHeading>
          <p className="mt-1 text-[0.9375rem] text-pretty text-muted">{style.line}</p>
          <p className="mt-2 text-[0.875rem] tabular-nums">
            {size} questions in {style.minutes} minutes. {taken.length} of {style.papers} papers
            taken.
          </p>
        </div>
        {next && (
          <Go
            to={{ tab: "practice", view: "papers", paper: `${style.id}-${next}` }}
            onNavigate={onNavigate}
            className={`${primaryButton} group shrink-0`}
          >
            Take paper {next}
            <Arrow />
          </Go>
        )}
      </div>
      <ul className="flex min-w-0 flex-wrap gap-2">
        {Array.from({ length: style.papers }, (_, i) => i + 1).map((n) => {
          const note = notes.papers[`${style.id}-${n}`];
          const share = note?.of ? note.best / note.of : 0;
          return (
            <li key={n}>
              <Go
                to={{ tab: "practice", view: "papers", paper: `${style.id}-${n}` }}
                onNavigate={onNavigate}
                className={`grid size-11 place-items-center rounded-lg border text-[0.875rem] font-medium tabular-nums transition-colors hover:border-ink ${note ? (share >= 0.7 ? "border-success/60 bg-success-soft" : "border-signal/50 bg-signal-soft") : "border-line"}`}
              >
                <span>
                  <span className="sr-only">{style.title} paper </span>
                  {n}
                  {note && (
                    <span className="sr-only">
                      , best {note.best} of {note.of}
                    </span>
                  )}
                </span>
              </Go>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type Answers = Record<string, string | number | undefined>;
const right = (item: PaperItem, answers: Answers): boolean => {
  const answer = answers[item.id];
  if (item.kind === "hand") return markHand(String(answer ?? ""), item.question) === true;
  if (item.kind === "choice") return answer === item.drill.answer;
  return answer === 1;
};
const isAnswered = (item: PaperItem, answers: Answers) => {
  const answer = answers[item.id];
  return typeof answer === "string" ? answer.trim() !== "" : answer !== undefined;
};
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

function TakePaper({
  sheet,
  onNavigate,
}: {
  sheet: Paper;
  onNavigate: (route: DeskRoute) => void;
}) {
  const id = `${sheet.style.id}-${sheet.number}`;
  const total = sheet.style.minutes * 60;
  const [stage, setStage] = useState<"ready" | "running" | "done">("ready");
  const [answers, setAnswers] = useState<Answers>({});
  const [left, setLeft] = useState(total);
  const [ends, setEnds] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const marked = sheet.items.filter((item) => item.kind !== "aloud");
  const score = marked.filter((item) => right(item, answers)).length;
  const answered = sheet.items.filter((item) => isAnswered(item, answers)).length;

  const finish = () => {
    setStage("done");
    notePaper(id, score, marked.length);
    window.scrollTo({ top: 0 });
    top.current?.focus();
  };
  const finishNow = useRef(finish);
  useEffect(() => {
    finishNow.current = finish;
  });
  useEffect(() => {
    if (stage !== "running") return;
    // From the end time, not by counting: a sleeping tab doesn't stop the clock.
    const tick = () => {
      const rest = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) finishNow.current();
    };
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [stage, ends]);

  const set = (item: string, value: string | number) =>
    setAnswers((before) => ({ ...before, [item]: value }));

  if (stage === "ready")
    return (
      <div className="grid min-w-0 gap-8">
        <ViewHead
          eyebrow={
            <Go
              to={{ tab: "practice", view: "papers" }}
              onNavigate={onNavigate}
              className="hover:text-ink"
            >
              All papers
            </Go>
          }
          title={`${sheet.style.title} Paper ${sheet.number}`}
          lead={sheet.style.line}
        />
        <section
          aria-label="Before you start"
          className="dash-rise grid max-w-[46rem] min-w-0 gap-5 rounded-2xl border border-line bg-canvas p-5 sm:p-7"
        >
          <ul className="grid gap-2.5 text-[0.9375rem]">
            <li>
              {sheet.items.length} questions, {sheet.style.minutes} minutes. The clock keeps going
              if you leave the page open.
            </li>
            <li>Take paper and a pencil. A simple calculator is fine.</li>
            <li>Nothing is marked until you hand it in. Empty answers count as wrong.</li>
          </ul>
          <button
            type="button"
            className={`${primaryButton} h-11 justify-self-start px-6`}
            onClick={() => {
              setEnds(Date.now() + total * 1000);
              setLeft(total);
              setStage("running");
              window.scrollTo({ top: 0 });
            }}
          >
            Start the clock
          </button>
        </section>
      </div>
    );

  if (stage === "done") {
    const share = marked.length ? score / marked.length : 0;
    return (
      <div ref={top} tabIndex={-1} className="grid min-w-0 gap-8 outline-none">
        <ViewHead
          title={`${score} of ${marked.length} Right`}
          lead={
            share >= 0.7
              ? "A good paper. Look at the ones you missed, then take a harder style."
              : "Read the steps of each one you missed, and drill it with new numbers before the next paper."
          }
          action={
            <>
              <Go
                to={{ tab: "practice", view: "papers" }}
                onNavigate={onNavigate}
                className={quietButton}
              >
                All papers
              </Go>
              {sheet.number < sheet.style.papers && (
                <Go
                  to={{
                    tab: "practice",
                    view: "papers",
                    paper: `${sheet.style.id}-${sheet.number + 1}`,
                  }}
                  onNavigate={onNavigate}
                  className={`${primaryButton} group`}
                >
                  Next paper
                  <Arrow />
                </Go>
              )}
            </>
          }
        />
        <div className="dash-rise flex min-w-0 items-center gap-5 rounded-2xl border border-line bg-canvas p-5">
          <Ring share={share} size={84} label="Score" />
          <p className="min-w-0 text-[0.9375rem] text-pretty text-muted">
            You used {clock(total - left)} of {clock(total)}.
            {left > total / 3 && share < 0.7 && " There was time left: use it to check."}
          </p>
        </div>
        <ol className="grid min-w-0 gap-4">
          {sheet.items.map((item, i) => (
            <Review key={item.id} item={item} n={i + 1} answers={answers} onNavigate={onNavigate} />
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div className="sticky top-[6.75rem] z-20 md:top-16 -mx-1 flex min-w-0 items-center justify-between gap-4 rounded-xl border border-line bg-canvas/95 px-4 py-2.5 backdrop-blur">
        <h1 className="min-w-0 truncate text-[1rem] font-semibold" tabIndex={-1} data-view-heading>
          {sheet.style.title} Paper {sheet.number}
        </h1>
        <span className="hidden text-[0.875rem] text-muted tabular-nums sm:block" role="status">
          {answered} of {sheet.items.length} answered
        </span>
        <span className="flex shrink-0 items-center gap-3">
          <span
            className={`text-[1.0625rem] font-semibold tabular-nums ${left <= 60 ? "sim-low text-signal" : ""}`}
          >
            <span className="sr-only">Time left </span>
            {clock(left)}
          </span>
          <button type="button" className={primaryButton} onClick={finish}>
            Hand in
          </button>
        </span>
      </div>
      <ol className="grid min-w-0 gap-5">
        {sheet.items.map((item, i) => (
          <li
            key={item.id}
            className="grid min-w-0 gap-4 rounded-2xl border border-line bg-canvas p-5 sm:p-6"
          >
            <p className="text-[0.875rem] text-muted">
              Question {i + 1}
              {item.kind === "aloud" && ", answered aloud"}
            </p>
            {item.kind === "hand" ? (
              <HandCard
                exam
                question={item.question}
                value={String(answers[item.id] ?? "")}
                onValue={(value) => set(item.id, value)}
              />
            ) : item.kind === "choice" ? (
              <ChoiceCard
                exam
                drill={item.drill}
                chosen={answers[item.id] as number | undefined}
                onChosen={(option) => set(item.id, option)}
              />
            ) : (
              <div className="grid gap-3">
                <p className="text-[1.0625rem] leading-relaxed text-pretty">{item.ask}</p>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={answers[item.id] !== undefined}
                  onClick={() => set(item.id, 0)}
                  className="flex items-center gap-3 justify-self-start text-[0.9375rem]"
                >
                  <span aria-hidden="true">
                    <DoneMark done={answers[item.id] !== undefined} label="" />
                  </span>
                  I&apos;ve said my answer aloud
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
      <button
        type="button"
        className={`${primaryButton} h-11 justify-self-start px-6`}
        onClick={finish}
      >
        Hand in
      </button>
    </div>
  );
}

function Review({
  item,
  n,
  answers,
  onNavigate,
}: {
  item: PaperItem;
  n: number;
  answers: Answers;
  onNavigate: (route: DeskRoute) => void;
}) {
  const good = right(item, answers);
  const given = isAnswered(item, answers);
  return (
    <li
      className={`grid min-w-0 gap-3 rounded-2xl border bg-canvas p-5 ${item.kind === "aloud" ? "border-line" : good ? "border-success/40" : "border-signal/50"}`}
    >
      <p className="text-[0.875rem] font-medium">
        <span className="text-muted">Question {n}. </span>
        {item.kind === "aloud"
          ? "Compare with your own answer"
          : good
            ? "Right"
            : given
              ? "Not right"
              : "Left empty"}
      </p>
      {item.kind === "hand" ? (
        <>
          <p className="text-pretty">{item.question.ask}</p>
          {given && !good && (
            <p className="text-[0.9375rem] text-muted">You wrote {String(answers[item.id])}.</p>
          )}
          <div className="text-[0.9375rem]">
            <HandSteps question={item.question} />
          </div>
        </>
      ) : item.kind === "choice" ? (
        <>
          <p className="text-pretty">{item.drill.ask}</p>
          {given && !good && (
            <p className="text-[0.9375rem] text-muted">
              You chose “{item.drill.options[answers[item.id] as number]}”.
            </p>
          )}
          <p className="text-[0.9375rem] text-pretty">
            <span className="font-semibold">{item.drill.options[item.drill.answer]}.</span>{" "}
            {item.drill.why}
          </p>
        </>
      ) : (
        <>
          <p className="text-pretty">{item.ask}</p>
          <ul className="grid list-disc gap-1 pl-5 text-[0.9375rem] marker:text-signal">
            {item.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </>
      )}
      {item.kind !== "aloud" && !good && (
        <Go
          to={{ tab: "practice", view: "drills", drill: item.id }}
          onNavigate={onNavigate}
          className="group inline-flex items-center gap-1.5 justify-self-start text-[0.875rem] font-medium text-signal"
        >
          Drill this
          <Arrow />
        </Go>
      )}
    </li>
  );
}
