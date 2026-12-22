import { analyseSyllabus, type SyllabusReading } from "@witness/content";
import {
  CUSTOM_LIMITS,
  GOAL_LABEL,
  MAX_SYLLABUS_LENGTH,
  PREF_LIMITS,
  type CustomRoadmap,
  type RoadmapGoal,
  type RoadmapPrefs,
} from "@witness/shared";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type DragEvent,
  type ReactNode,
} from "react";
import { Tabs } from "@/components/ui/Tabs";
import { DocumentError, isImage, readDocument } from "@/lib/read-document";
import { WittyOrb } from "@/features/workspace/coach/WittyOrb";
import type { CustomizeRequest } from "@/features/workspace/source";
import type { DashboardData } from "./DashboardPage";
import { useHeadingFocus } from "./focus";
import type { Route } from "./model";
import { MINE } from "./own-routes";
import { TabHeading } from "./parts";

type Navigate = (route: Route) => void;
type Customize = (
  request: CustomizeRequest,
) => Promise<{ roadmap: CustomRoadmap; polished: boolean }>;

const back = (onNavigate: Navigate, roadmap: string | null) =>
  onNavigate({ tab: "roadmaps", course: null, practiceCourse: null, roadmap });

type Stage = "add" | "ask" | "customizing";
type Input = "paste" | "file" | "shot";
const INPUTS = [
  { id: "paste", label: "Paste text" },
  { id: "file", label: "Upload a file" },
  { id: "shot", label: "Screenshot" },
] as const;

/** Words Witty cycles through while it works. */
const CUSTOMIZING_WORDS = [
  "Customizing",
  "Tailoring",
  "Personalising",
  "Fine-tuning",
  "Shaping",
  "Arranging",
  "Balancing",
  "Polishing",
] as const;

/** The least time the customizing screen shows, so its steps can be read. */
const MIN_CUSTOMIZING_MS = 4800;

const GOALS: { id: RoadmapGoal; lead: string }[] = [
  { id: "pass", lead: "Cover every unit, skip the extras when time is short." },
  { id: "top", lead: "Every lesson and check, with practice to score well." },
  { id: "placement", lead: "Plus interview-style problems after each unit." },
];

const GENERIC_NAME =
  /^(img|image|screenshot|scan|photo|syllabus|document|doc|untitled|file)[\s_-]*\d*$/i;

/** Today as YYYY-MM-DD in India, for the date picker's minimum. */
function todayInIndia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Create your roadmap: add a syllabus (pasted, as a PDF or text file, or as a screenshot), answer
 * a few questions from Witty, then watch Witty customise it. The customising is real: the server
 * reads the syllabus again, plans every unit from the answers and saves it.
 */
export function RoadmapWizard({
  data,
  onNavigate,
  onCustomize,
}: {
  data: DashboardData;
  onNavigate: Navigate;
  onCustomize: Customize;
}) {
  useHeadingFocus();
  const ids = useId();
  const [stage, setStage] = useState<Stage>("add");
  const [input, setInput] = useState<Input>("paste");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [reading, setReading] = useState<SyllabusReading | null>(null);
  const [busy, setBusy] = useState<{ what: string; share: number | null } | null>(null);
  const [shot, setShot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<RoadmapPrefs>({
    examDate: null,
    hoursPerWeek: 6,
    goal: "top",
    focus: [],
    done: [],
    notes: "",
  });
  const [noDate, setNoDate] = useState(false);
  const shotUrl = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (shotUrl.current) URL.revokeObjectURL(shotUrl.current);
    },
    [],
  );

  async function readFile(file: File) {
    setError(null);
    const image = isImage(file);
    if (image) {
      if (shotUrl.current) URL.revokeObjectURL(shotUrl.current);
      shotUrl.current = URL.createObjectURL(file);
      setShot(shotUrl.current);
    }
    setBusy({
      what: image ? "Reading your screenshot" : "Reading your file",
      share: image ? 0 : null,
    });
    try {
      const content = await readDocument(file, (share) =>
        setBusy({ what: "Reading your screenshot", share }),
      );
      setText((current) => (image && current.trim() ? `${current.trim()}\n${content}` : content));
      // A screenshot's or a generic file's name ("IMG_2031", "syllabus") makes a poor title: the
      // syllabus's own first line names it better, so leave those to the reader.
      const name = file.name.replace(/\.[a-z0-9]+$/i, "");
      if (!title && !image && !GENERIC_NAME.test(name))
        setTitle(name.slice(0, CUSTOM_LIMITS.title));
    } catch (problem) {
      setError(problem instanceof DocumentError ? problem.message : "That file couldn't be read.");
    } finally {
      setBusy(null);
    }
  }

  function onPasteImage(event: ClipboardEvent) {
    const file = [...event.clipboardData.files].find(isImage);
    if (!file) return;
    event.preventDefault();
    setInput("shot");
    void readFile(file);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) void readFile(file);
  }

  function next() {
    setError(null);
    if (text.trim().length < 10) {
      setError("Add your syllabus first: paste it, upload a file or add a screenshot.");
      return;
    }
    const result = analyseSyllabus(text, data.workspace.stack, title.trim() || undefined);
    if (result.topics === 0 || result.roadmap.steps.length === 0) {
      setError("No topics were found in that text. Add the units and topics of your syllabus.");
      return;
    }
    setReading(result);
    setPrefs((current) => ({ ...current, focus: [], done: [] }));
    setStage("ask");
  }

  const units = reading?.roadmap.steps.slice(0, CUSTOM_LIMITS.steps) ?? [];

  return (
    <div className="space-y-6" onPaste={stage === "add" ? onPasteImage : undefined}>
      <button
        type="button"
        onClick={() => back(onNavigate, null)}
        className="group inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-muted hover:text-ink"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4 transition-transform group-hover:-translate-x-0.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 10H5M9 5.5 4.5 10 9 14.5" />
        </svg>
        All roadmaps
      </button>
      <TabHeading
        title="Create your roadmap"
        lead="Give Witty your college syllabus. It asks a few questions, then plans every unit around your exam, your time and what you find hard."
      />

      <Stepper stage={stage} />

      {stage === "add" && (
        <section
          aria-label="Add your syllabus"
          className="wiz-panel rounded-2xl border border-line bg-canvas p-5 sm:p-6"
        >
          <label htmlFor={`${ids}-title`} className="block text-[0.875rem] font-semibold">
            Roadmap name <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={`${ids}-title`}
            value={title}
            maxLength={CUSTOM_LIMITS.title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="For example: Web Technologies, semester 5"
            className="mt-1.5 h-11 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem]"
          />

          <div className="mt-5">
            <Tabs
              items={INPUTS}
              value={input}
              onChange={setInput}
              label="How to add your syllabus"
              idPrefix="wiz-input"
              controls="wiz-input-panel"
              variant="segment"
            />
          </div>

          <div
            id="wiz-input-panel"
            role="tabpanel"
            aria-labelledby={`wiz-input-${input}`}
            className="mt-4"
          >
            {input === "paste" && (
              <p className="text-[0.8125rem] text-muted">
                Paste the units and topics. You can also paste a screenshot here with Ctrl+V.
              </p>
            )}
            {input !== "paste" && (
              <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={onDrop}
                className="wiz-drop group flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong px-4 py-8 text-center transition-colors hover:border-signal focus-within:border-signal focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-signal"
              >
                <input
                  type="file"
                  accept={
                    input === "shot"
                      ? "image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                      : ".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                  }
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void readFile(file);
                  }}
                  className="sr-only"
                  disabled={busy !== null}
                />
                <span
                  aria-hidden="true"
                  className="grid size-12 place-items-center rounded-full bg-signal-soft text-signal transition-transform group-hover:-translate-y-0.5"
                >
                  {input === "shot" ? <CameraIcon /> : <FileIcon />}
                </span>
                <span className="text-[0.9375rem] font-semibold">
                  {input === "shot" ? "Choose a screenshot or photo" : "Choose a PDF or text file"}
                </span>
                <span className="text-[0.8125rem] text-muted">
                  {input === "shot"
                    ? "PNG, JPG or WebP. Drop it here or paste it with Ctrl+V. Read on your device."
                    : "Up to 8 MB. Drop it here. Read on your device."}
                </span>
              </label>
            )}

            {busy && (
              <div className="mt-4 rounded-xl border border-line bg-surface p-3.5" role="status">
                <div className="flex items-center gap-3">
                  {shot && input === "shot" && (
                    <img
                      src={shot}
                      alt=""
                      className="size-12 shrink-0 rounded-md object-cover ring-1 ring-line"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.875rem] font-medium">
                      {busy.what}
                      {busy.share !== null && ` ${Math.round(busy.share * 100)}%`}
                    </p>
                    <span
                      className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line"
                      aria-hidden="true"
                    >
                      <span
                        className={`block h-full rounded-full bg-signal ${busy.share === null ? "wiz-indeterminate w-1/3" : "transition-[width] duration-300"}`}
                        style={
                          busy.share === null
                            ? undefined
                            : { width: `${Math.max(4, busy.share * 100)}%` }
                        }
                      />
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4">
              <label htmlFor={`${ids}-text`} className="block text-[0.875rem] font-semibold">
                {input === "paste" ? "Your syllabus" : "What Witty will read"}{" "}
                <span className="font-normal text-muted">(you can correct it)</span>
              </label>
              <textarea
                id={`${ids}-text`}
                value={text}
                maxLength={MAX_SYLLABUS_LENGTH}
                onChange={(event) => setText(event.target.value)}
                rows={input === "paste" ? 10 : 6}
                placeholder={
                  "Unit 1: HTML5, semantic tags, forms; CSS box model, flexbox\nUnit 2: JavaScript loops, functions, DOM, events\nExperiment 3: REST API with Express and MongoDB"
                }
                className="mt-1.5 w-full rounded-lg border border-line-strong bg-canvas p-3 font-mono text-[0.8125rem] leading-relaxed"
              />
              <p className="mt-1 text-[0.8125rem] text-muted">
                {text.length.toLocaleString("en-IN")} of{" "}
                {MAX_SYLLABUS_LENGTH.toLocaleString("en-IN")} characters
              </p>
            </div>
          </div>

          {error && <ErrorLine>{error}</ErrorLine>}
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={next}
              disabled={busy !== null}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-[0.9375rem] font-semibold text-canvas transition-transform hover:-translate-y-px disabled:opacity-60"
            >
              Next: a few questions
              <ArrowIcon />
            </button>
          </div>
        </section>
      )}

      {stage === "ask" && reading && (
        <Questions
          reading={reading}
          units={units.map((unit) => unit.title)}
          prefs={prefs}
          noDate={noDate}
          error={error}
          onNoDate={setNoDate}
          onChange={setPrefs}
          onBack={() => {
            setError(null);
            setStage("add");
          }}
          onSubmit={() => {
            setError(null);
            if (!noDate && !prefs.examDate) {
              setError("Pick your exam date, or tick “No fixed date”.");
              return;
            }
            setStage("customizing");
          }}
        />
      )}

      {stage === "customizing" && reading && (
        <Customizing
          units={units.length}
          topics={reading.topics}
          focus={prefs.focus.length}
          hasExam={!noDate && prefs.examDate !== null}
          run={() =>
            onCustomize({
              text,
              ...(title.trim() ? { title: title.trim() } : {}),
              prefs: { ...prefs, examDate: noDate ? null : prefs.examDate },
            })
          }
          onDone={() => back(onNavigate, MINE)}
          onFail={(message) => {
            setError(message);
            setStage("ask");
          }}
        />
      )}
    </div>
  );
}

function Stepper({ stage }: { stage: Stage }) {
  const steps: { id: Stage; label: string }[] = [
    { id: "add", label: "Syllabus" },
    { id: "ask", label: "Questions" },
    { id: "customizing", label: "Customise" },
  ];
  const at = steps.findIndex((step) => step.id === stage);
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Steps">
      {steps.map((step, index) => {
        const state = index < at ? "done" : index === at ? "now" : "next";
        return (
          <li key={step.id} className="min-w-0" aria-current={state === "now" ? "step" : undefined}>
            <span className="block h-1 overflow-hidden rounded-full bg-line">
              <span
                className={`wiz-step-fill block h-full rounded-full bg-signal ${state === "next" ? "w-0" : "w-full"}`}
              />
            </span>
            <span
              className={`mt-2 flex items-center gap-1.5 text-[0.8125rem] ${state === "next" ? "text-muted" : "font-semibold"}`}
            >
              <span
                aria-hidden="true"
                className={`grid size-5 shrink-0 place-items-center rounded-full text-[0.6875rem] ${
                  state === "done"
                    ? "bg-success text-on-success"
                    : state === "now"
                      ? "bg-signal text-on-signal"
                      : "bg-surface ring-1 ring-line"
                }`}
              >
                {state === "done" ? "✓" : index + 1}
              </span>
              <span className="min-w-0 truncate">
                <span className="sr-only">
                  {state === "done" ? "Done: " : state === "now" ? "Now: " : "Next: "}
                </span>
                {step.label}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Questions({
  reading,
  units,
  prefs,
  noDate,
  error,
  onNoDate,
  onChange,
  onBack,
  onSubmit,
}: {
  reading: SyllabusReading;
  units: string[];
  prefs: RoadmapPrefs;
  noDate: boolean;
  error: string | null;
  onNoDate: (value: boolean) => void;
  onChange: (prefs: RoadmapPrefs) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const ids = useId();
  const set = <K extends keyof RoadmapPrefs>(key: K, value: RoadmapPrefs[K]) =>
    onChange({ ...prefs, [key]: value });
  const toggle = (key: "focus" | "done", index: number) => {
    const list = prefs[key];
    const nextList = list.includes(index)
      ? list.filter((i) => i !== index)
      : [...list, index].sort((a, b) => a - b);
    // A unit can't be both hard and already finished.
    const other = key === "focus" ? "done" : "focus";
    onChange({ ...prefs, [key]: nextList, [other]: prefs[other].filter((i) => i !== index) });
  };
  return (
    <section aria-label="Witty's questions" className="space-y-4">
      <div className="wiz-panel flex items-start gap-3 rounded-2xl border border-line bg-canvas p-4 sm:p-5">
        <WittyOrb mood="speaking" size={56} className="shrink-0" />
        <div className="wiz-bubble min-w-0 rounded-2xl rounded-tl-sm bg-surface px-4 py-3">
          <p className="text-[0.9375rem] font-semibold">
            I found {units.length} {units.length === 1 ? "unit" : "units"} and {reading.topics}{" "}
            topics.
          </p>
          <p className="mt-0.5 text-[0.875rem] text-muted">
            {reading.matched} of them are taught on Witness. A few questions, so I can plan it
            around you.
          </p>
        </div>
      </div>

      <Question index={1} title="When is your exam?" lead="I'll keep the last week for revision.">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor={`${ids}-date`} className="sr-only">
            Exam date
          </label>
          <input
            id={`${ids}-date`}
            type="date"
            min={todayInIndia()}
            value={prefs.examDate ?? ""}
            disabled={noDate}
            onChange={(event) => set("examDate", event.target.value || null)}
            className="h-11 rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] disabled:opacity-50"
          />
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-[0.875rem]">
            <input
              type="checkbox"
              checked={noDate}
              onChange={(event) => onNoDate(event.target.checked)}
              className="size-4 accent-[var(--signal)]"
            />
            No fixed date
          </label>
        </div>
      </Question>

      <Question
        index={2}
        title="How many hours a week can you give?"
        lead="Be honest: a plan you can keep beats a perfect one."
      >
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor={`${ids}-hours`} className="sr-only">
            Hours a week
          </label>
          <input
            id={`${ids}-hours`}
            type="range"
            min={PREF_LIMITS.minHours}
            max={40}
            value={prefs.hoursPerWeek}
            onChange={(event) => set("hoursPerWeek", Number(event.target.value))}
            className="wiz-range h-11 min-w-0 flex-1 accent-[var(--signal)]"
          />
          <output
            htmlFor={`${ids}-hours`}
            className="w-24 text-right text-[1rem] font-semibold tabular-nums"
          >
            {prefs.hoursPerWeek} {prefs.hoursPerWeek === 1 ? "hour" : "hours"}
          </output>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[3, 6, 10, 15].map((hours) => (
            <button
              key={hours}
              type="button"
              aria-pressed={prefs.hoursPerWeek === hours}
              onClick={() => set("hoursPerWeek", hours)}
              className="h-9 rounded-full border border-line-strong px-3 text-[0.8125rem] font-medium aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
            >
              {hours} a week
            </button>
          ))}
        </div>
      </Question>

      <Question index={3} title="What are you aiming for?">
        <div role="radiogroup" aria-label="Your goal" className="grid gap-2 sm:grid-cols-3">
          {GOALS.map((goal) => {
            const on = prefs.goal === goal.id;
            return (
              <button
                key={goal.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set("goal", goal.id)}
                className={`min-w-0 rounded-xl border p-3.5 text-left transition-colors ${on ? "border-signal bg-signal-soft" : "border-line hover:border-ink"}`}
              >
                <span className="flex items-center gap-2 text-[0.9375rem] font-semibold">
                  <span
                    aria-hidden="true"
                    className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${on ? "border-signal" : "border-line-strong"}`}
                  >
                    {on && <span className="size-2 rounded-full bg-signal" />}
                  </span>
                  {GOAL_LABEL[goal.id]}
                </span>
                <span className="mt-1 block text-[0.8125rem] text-muted">{goal.lead}</span>
              </button>
            );
          })}
        </div>
      </Question>

      <Question
        index={4}
        title="Which units feel hard?"
        lead="They get more time and extra practice. Skip if none."
      >
        <UnitChips
          units={units}
          picked={prefs.focus}
          onToggle={(i) => toggle("focus", i)}
          label="Hard units"
          tone="signal"
        />
      </Question>

      <Question
        index={5}
        title="Anything already finished in class?"
        lead="Those become a short revision."
      >
        <UnitChips
          units={units}
          picked={prefs.done}
          onToggle={(i) => toggle("done", i)}
          label="Finished units"
          tone="success"
        />
      </Question>

      <Question
        index={6}
        title="Anything else Witty should know?"
        lead="Optional. For example: lab exam first, weak at recursion."
      >
        <label htmlFor={`${ids}-notes`} className="sr-only">
          Notes for Witty
        </label>
        <textarea
          id={`${ids}-notes`}
          value={prefs.notes}
          maxLength={PREF_LIMITS.notes}
          onChange={(event) => set("notes", event.target.value)}
          rows={3}
          className="w-full rounded-lg border border-line-strong bg-canvas p-3 text-[0.9375rem]"
        />
      </Question>

      {error && <ErrorLine>{error}</ErrorLine>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-11 px-2 text-[0.875rem] font-medium text-muted hover:text-ink"
        >
          Back to the syllabus
        </button>
        <button
          type="button"
          onClick={onSubmit}
          className="wiz-go inline-flex h-12 items-center gap-2 rounded-xl bg-signal px-6 text-[0.9375rem] font-semibold text-on-signal transition-transform hover:-translate-y-px"
        >
          <SparkIcon />
          Customize my roadmap
        </button>
      </div>
    </section>
  );
}

function Question({
  index,
  title,
  lead,
  children,
}: {
  index: number;
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <fieldset
      className="wiz-panel min-w-0 rounded-2xl border border-line bg-canvas p-4 sm:p-5"
      style={{ "--wiz-i": index } as CSSProperties}
    >
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="flex items-baseline gap-2 text-[1rem] font-semibold">
        <span className="text-[0.8125rem] font-semibold text-signal tabular-nums">{index}.</span>
        {title}
      </p>
      {lead && <p className="mt-0.5 text-[0.8125rem] text-muted">{lead}</p>}
      <div className="mt-3">{children}</div>
    </fieldset>
  );
}

function UnitChips({
  units,
  picked,
  onToggle,
  label,
  tone,
}: {
  units: string[];
  picked: number[];
  onToggle: (index: number) => void;
  label: string;
  tone: "signal" | "success";
}) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
      {units.map((unit, index) => {
        const on = picked.includes(index);
        return (
          <li key={`${unit}-${index}`} className="max-w-full">
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(index)}
              className={`inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-left text-[0.8125rem] font-medium transition-colors ${
                on
                  ? tone === "signal"
                    ? "border-signal bg-signal-soft"
                    : "border-success bg-success-soft"
                  : "border-line-strong hover:border-ink"
              }`}
            >
              <span aria-hidden="true">{on ? "✓" : "+"}</span>
              <span className="min-w-0 break-words">{unit}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Witty at work. The request to customise starts at once; the screen shows for at least
 * MIN_CUSTOMIZING_MS so each step can be read, and moves on when both are done.
 */
function Customizing({
  units,
  topics,
  focus,
  hasExam,
  run,
  onDone,
  onFail,
}: {
  units: number;
  topics: number;
  focus: number;
  hasExam: boolean;
  run: () => Promise<{ roadmap: CustomRoadmap; polished: boolean }>;
  onDone: () => void;
  onFail: (message: string) => void;
}) {
  const steps = [
    `Reading ${units} ${units === 1 ? "unit" : "units"}`,
    `Matching ${topics} topics to lessons`,
    hasExam ? "Planning the weeks to your exam" : "Planning your weeks",
    focus > 0
      ? `Giving ${focus} hard ${focus === 1 ? "unit" : "units"} extra time`
      : "Balancing practice and checks",
    "Writing a tip for every step",
  ];
  const [tick, setTick] = useState(0);
  const [done, setDone] = useState<null | { steps: number }>(null);
  const started = useRef(false);
  const callbacks = useRef({ run, onDone, onFail });
  useEffect(() => {
    callbacks.current = { run, onDone, onFail };
  });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const start = Date.now();
    const work = callbacks.current.run();
    const timer = window.setInterval(() => setTick((value) => value + 1), 900);
    let leave: number | undefined;
    work.then(
      (result) => {
        const wait = Math.max(0, MIN_CUSTOMIZING_MS - (Date.now() - start));
        leave = window.setTimeout(() => {
          window.clearInterval(timer);
          setDone({ steps: result.roadmap.steps.length });
          leave = window.setTimeout(() => callbacks.current.onDone(), 1100);
        }, wait);
      },
      (problem: unknown) => {
        window.clearInterval(timer);
        callbacks.current.onFail(
          problem instanceof Error && problem.message
            ? problem.message
            : "Witty couldn't customise it. Try again.",
        );
      },
    );
    return () => {
      window.clearInterval(timer);
      if (leave) window.clearTimeout(leave);
    };
  }, []);

  const word = CUSTOMIZING_WORDS[tick % CUSTOMIZING_WORDS.length];
  const reached = done ? steps.length : Math.min(steps.length - 1, Math.floor(tick / 1.2));
  return (
    <section
      aria-label="Witty is customising your roadmap"
      className="wiz-stage relative overflow-hidden rounded-2xl border border-line bg-canvas px-5 py-10 sm:px-8"
    >
      <div aria-hidden="true" className="wiz-glow pointer-events-none absolute inset-0" />
      <div className="relative mx-auto flex max-w-md flex-col items-center text-center">
        <div className="relative">
          <span
            aria-hidden="true"
            className="wiz-orbit absolute inset-[-18px] rounded-full border border-dashed border-signal/40"
          />
          <span aria-hidden="true" className="wiz-orbit-dot absolute inset-[-18px]">
            <span className="absolute top-0 left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal" />
          </span>
          <WittyOrb mood={done ? "happy" : "thinking"} size={120} />
        </div>
        <p className="mt-7 h-9 text-[1.5rem] font-semibold tracking-[-0.01em]" aria-hidden="true">
          {done ? (
            <span className="wiz-word inline-block">Your roadmap is ready</span>
          ) : (
            <span key={word} className="wiz-word inline-block">
              {word}
              <span className="wiz-dots" />
            </span>
          )}
        </p>
        <p className="sr-only" role="status">
          {done
            ? `Your roadmap is ready, with ${done.steps} steps.`
            : `Witty is customising your roadmap: ${steps[reached]}.`}
        </p>
        <ol className="mt-6 w-full space-y-2 text-left">
          {steps.map((step, index) => {
            const state =
              index < reached
                ? "done"
                : index === reached && !done
                  ? "now"
                  : done
                    ? "done"
                    : "next";
            return (
              <li
                key={step}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.875rem] transition-colors ${state === "now" ? "bg-signal-soft font-semibold" : ""} ${state === "next" ? "text-muted" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-5 shrink-0 place-items-center rounded-full text-[0.6875rem] ${
                    state === "done"
                      ? "wiz-tick bg-success text-on-success"
                      : state === "now"
                        ? "wiz-spin border-2 border-signal border-t-transparent"
                        : "ring-1 ring-line"
                  }`}
                >
                  {state === "done" ? "✓" : ""}
                </span>
                <span className="min-w-0">{step}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function ErrorLine({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-4 text-[0.875rem] text-[#b91c1c] dark:text-[#f87171]">
      {children}
    </p>
  );
}

const icon = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;
function ArrowIcon() {
  return (
    <svg {...icon} className="size-4">
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  );
}
function FileIcon() {
  return (
    <svg {...icon} className="size-6">
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <path d="M14 3v6h6M8 13h8M8 17h5" />
    </svg>
  );
}
function CameraIcon() {
  return (
    <svg {...icon} className="size-6">
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
  );
}
function SparkIcon() {
  return (
    <svg {...icon} className="size-4">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />
    </svg>
  );
}
