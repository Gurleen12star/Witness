import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { WORDMARK } from "@/components/layout/wordmark";
import { useReducedMotion } from "@/lib/motion";
import { exercise, flows, helpLevels, insights, progress, type HelpLevel } from "./campus";
import { connect, type Box } from "./connections";

/** How long each AI help setting shows before the mockup tries the next one by itself. */
const CYCLE_MS = 3800;

/**
 * One lab, three views: the faculty sets it up and chooses how much AI help it allows, the
 * student practises with exactly that help, and the class's runs come back as patterns, never
 * names. Changing the faculty's setting changes what the student sees. It tries each setting by
 * itself while on screen, until the visitor picks one.
 */
export function CampusMap() {
  const [level, setLevel] = useState<HelpLevel>("hints");
  const [chosen, setChosen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const still = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0.25 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (still || chosen || paused || !visible) return;
    const timer = window.setInterval(() => {
      setLevel((current) => {
        const index = helpLevels.findIndex((option) => option.id === current);
        return helpLevels[(index + 1) % helpLevels.length]?.id ?? current;
      });
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [still, chosen, paused, visible]);

  const choose = (next: HelpLevel) => {
    setLevel(next);
    setChosen(true);
  };

  const faculty = <FacultyCard level={level} onChoose={choose} />;
  const student = <StudentCard level={level} />;
  const classInsights = <InsightsCard />;

  return (
    <div
      ref={ref}
      role="group"
      aria-label="How one lab works with Witness, for faculty and students"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      className="overflow-hidden rounded-2xl border border-line bg-canvas/95"
    >
      <WideLoop faculty={faculty} student={student} insights={classInsights} animate={!still} />

      {/* The same loop as a list, on smaller screens. */}
      <ol className="flex flex-col gap-3 p-4 sm:p-6 lg:hidden">
        <li>{faculty}</li>
        <FlowStep label={flows.practice} />
        <li>{student}</li>
        <FlowStep label={flows.patterns} />
        <li>{classInsights}</li>
        <FlowStep label={flows.teaching} />
      </ol>
    </div>
  );
}

/**
 * The wide layout: the cards sit in a grid at their natural size, and the loop between them is
 * drawn from where they end up, so it always meets their edges.
 */
function WideLoop({
  faculty,
  student,
  insights,
  animate,
}: {
  faculty: ReactNode;
  student: ReactNode;
  insights: ReactNode;
  animate: boolean;
}) {
  const area = useRef<HTMLDivElement>(null);
  const facultyRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const studentRef = useRef<HTMLDivElement>(null);
  const insightsRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{
    width: number;
    height: number;
    lines: ReturnType<typeof connect>;
  } | null>(null);

  useEffect(() => {
    const root = area.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const origin = root.getBoundingClientRect();
      if (origin.width === 0) return;
      const box = (element: HTMLElement | null): Box => {
        const rect = element?.getBoundingClientRect() ?? origin;
        return {
          left: rect.left - origin.left,
          top: rect.top - origin.top,
          width: rect.width,
          height: rect.height,
        };
      };
      setLayout({
        width: origin.width,
        height: origin.height,
        lines: connect({
          faculty: box(facultyRef.current),
          hub: box(hubRef.current),
          student: box(studentRef.current),
          insights: box(insightsRef.current),
        }),
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    for (const part of [facultyRef, hubRef, studentRef, insightsRef]) {
      if (part.current) observer.observe(part.current);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={area}
      className="relative hidden grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)_minmax(0,1fr)] items-center gap-x-[7%] gap-y-20 p-10 lg:grid"
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={layout ? `0 0 ${layout.width} ${layout.height}` : undefined}
      >
        <defs>
          <pattern id="campus-grid" width="26" height="26" patternUnits="userSpaceOnUse">
            <path d="M26 0H0V26" fill="none" className="stroke-line" strokeWidth="0.6" />
          </pattern>
          <radialGradient id="campus-fade" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="campus-mask">
            <rect width="100%" height="100%" fill="url(#campus-fade)" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="url(#campus-grid)" mask="url(#campus-mask)" />
        {layout &&
          Object.entries(layout.lines).map(([id, line]) => (
            <g key={id}>
              <path
                d={line.d}
                fill="none"
                strokeWidth="1.8"
                strokeLinecap="round"
                className="stroke-signal"
              />
              {animate &&
                [0, 1].map((delay) => (
                  <circle key={delay} r="4" className="fill-signal">
                    <animateMotion
                      dur="2.4s"
                      begin={`${delay}s`}
                      repeatCount="indefinite"
                      path={line.d}
                    />
                  </circle>
                ))}
            </g>
          ))}
      </svg>

      {layout &&
        (Object.keys(flows) as (keyof typeof flows)[]).map((id) => (
          <span
            key={id}
            aria-hidden="true"
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line bg-canvas px-2.5 py-1 text-[0.75rem] whitespace-nowrap text-muted"
            style={{ left: layout.lines[id].label.x, top: layout.lines[id].label.y }}
          >
            {flows[id]}
          </span>
        ))}

      <div ref={facultyRef} className="relative">
        {faculty}
      </div>
      <div ref={hubRef} className="relative mx-auto">
        <div className="rounded-2xl border-[1.5px] border-signal bg-canvas px-6 py-4 shadow-[0_0_40px_-6px_var(--signal)]">
          <svg
            viewBox={WORDMARK.viewBox}
            className="h-5 w-auto text-ink"
            aria-label="Witness"
            role="img"
          >
            <path
              d={WORDMARK.path}
              fill="currentColor"
              stroke="currentColor"
              strokeWidth={WORDMARK.stroke}
            />
            <circle
              cx={WORDMARK.dot.cx}
              cy={WORDMARK.dot.cy}
              r={WORDMARK.dot.r}
              className="fill-signal"
            />
          </svg>
        </div>
      </div>
      <div ref={studentRef} className="relative">
        {student}
      </div>
      <div ref={insightsRef} className="relative col-span-3 w-full max-w-sm justify-self-center">
        {insights}
      </div>
    </div>
  );
}

function FlowStep({ label }: { label: string }) {
  return (
    <li aria-hidden="true" className="flex items-center gap-2 pl-5 text-[0.8125rem] text-muted">
      <span className="h-5 w-px bg-signal" />
      {label}
    </li>
  );
}

function CardHead({ who, title }: { who: string; title: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
      <span className="text-[0.8125rem] font-semibold text-ink">{title}</span>
      <span className="rounded-full bg-surface px-2 py-0.5 text-[0.6875rem] font-medium text-muted">
        {who}
      </span>
    </div>
  );
}

function FacultyCard({
  level,
  onChoose,
}: {
  level: HelpLevel;
  onChoose: (level: HelpLevel) => void;
}) {
  // The card shows twice (wide layout and list), so its label id must be unique to each.
  const labelId = useId();
  return (
    <div className="rounded-xl border border-line-strong bg-canvas shadow-[0_18px_40px_-28px_rgb(0_0_0/0.5)]">
      <CardHead who="Faculty" title="Lab 4: Linked lists" />
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2.5 rounded-lg border border-dashed border-line-strong px-3 py-2">
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4 shrink-0 text-muted"
            fill="none"
          >
            <path
              d="M4 1.5h5l3 3v10H4z"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path d="M9 1.5v3h3" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          </svg>
          <span className="min-w-0 truncate text-[0.8125rem] text-ink">lab-4-manual.pdf</span>
          <span className="ml-auto shrink-0 text-[0.75rem] text-success">6 exercises</span>
        </div>
        <div>
          <p id={labelId} className="text-[0.75rem] font-medium text-muted">
            AI help in this lab
          </p>
          <div
            role="group"
            aria-labelledby={labelId}
            className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-surface p-1"
          >
            {helpLevels.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={option.id === level}
                onClick={() => onChoose(option.id)}
                className={`rounded-md px-1 py-1.5 text-[0.75rem] font-medium transition-colors ${
                  option.id === level
                    ? "bg-canvas text-ink shadow-[0_1px_2px_rgb(0_0_0/0.15)]"
                    : "text-muted hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[0.75rem] text-muted">
            <span>Finished this week</span>
            <span className="text-ink tabular-nums">
              {progress.finished} of {progress.students}
            </span>
          </div>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface">
            <span
              className="block h-full rounded-full bg-ink"
              style={{ width: `${(progress.finished / progress.students) * 100}%` }}
            />
          </span>
        </div>
      </div>
    </div>
  );
}

function StudentCard({ level }: { level: HelpLevel }) {
  const help = helpLevels.find((option) => option.id === level) ?? helpLevels[1];
  const ghost = level === "full";
  return (
    <div className="rounded-xl border border-line-strong bg-canvas shadow-[0_18px_40px_-28px_rgb(0_0_0/0.5)]">
      <CardHead who="Student" title={exercise.file} />
      <pre className="overflow-hidden px-4 pt-3 font-mono text-[0.71875rem] leading-[1.6] text-ink">
        {exercise.lines.map((line, index) =>
          index === exercise.missing ? (
            <span key={line} className="block">
              {"        "}
              {ghost ? (
                <span className="text-muted">{line.trim()}</span>
              ) : (
                <span className="rounded border border-dashed border-signal px-1.5 text-signal">
                  your line
                </span>
              )}
            </span>
          ) : (
            <span key={line} className="block whitespace-pre">
              {line}
            </span>
          ),
        )}
      </pre>
      {help && (
        <div className="m-3 mt-2 rounded-lg border border-line bg-surface px-3 py-2">
          <p className="text-[0.75rem] font-semibold text-ink">{help.student.title}</p>
          <p className="mt-0.5 text-[0.75rem] leading-snug text-muted">{help.student.body}</p>
        </div>
      )}
    </div>
  );
}

function InsightsCard() {
  const most = Math.max(...insights.patterns.map((pattern) => pattern.count));
  return (
    <div className="rounded-xl border border-line-strong bg-canvas shadow-[0_18px_40px_-28px_rgb(0_0_0/0.5)]">
      <CardHead who="Faculty, T&P cell" title="Class insights" />
      <div className="p-4 pt-3">
        <p className="text-[0.75rem] text-muted">
          {insights.course}, {insights.students} students. Patterns, never names.
        </p>
        <ul className="mt-2.5 flex flex-col gap-2">
          {insights.patterns.map((pattern) => (
            <li
              key={pattern.name}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1"
            >
              <span className="truncate text-[0.75rem] text-ink">{pattern.name}</span>
              <span className="text-[0.75rem] text-muted tabular-nums">{pattern.count}</span>
              <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-surface">
                <span
                  className="block h-full rounded-full bg-signal"
                  style={{ width: `${(pattern.count / most) * 100}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 border-t border-line pt-2.5 text-[0.75rem] text-muted">
          Ready for {insights.placement.track}:{" "}
          <span className="font-semibold text-ink">
            {insights.placement.ready} of {insights.students}
          </span>
        </p>
      </div>
    </div>
  );
}
