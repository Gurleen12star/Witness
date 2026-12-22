import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/** Each scene of the walkthrough plays for this long before the next. */
const SCENE_MS = 4200;

type Scene = { id: string; title: string; text: string };

const SCENES: Scene[] = [
  {
    id: "ticket",
    title: "Get a repo and a ticket",
    text: "A small real codebase you've never seen, and a ticket saying what's wrong or what to add.",
  },
  {
    id: "read",
    title: "Find your way round",
    text: "The architecture view shows how a request travels: page, route, service, database.",
  },
  {
    id: "change",
    title: "Make the change with Witty",
    text: "Ask, plan or let Witty's agent draft it. You read every line before you keep it.",
  },
  {
    id: "test",
    title: "Hidden tests check it",
    text: "Your change runs against tests you can't see, the way a reviewer would try it.",
  },
  {
    id: "explain",
    title: "Explain what you shipped",
    text: "Witty asks why you changed what you did. Understanding scores as much as passing.",
  },
];

/**
 * How a repo round works, as a short film in five scenes that plays by itself and can be stepped
 * through: the ticket, reading the code, the change, the hidden tests and the explanation. With
 * reduced motion it doesn't play by itself; every scene is still a click away.
 */
export function RepoHowItWorks() {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(
      () => setScene((value) => (value + 1) % SCENES.length),
      SCENE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [playing, scene]);
  const current = SCENES[scene] ?? SCENES[0];
  if (!current) return null;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
      <div className="min-w-0">
        <ol className="space-y-1.5" aria-label="How a repo round works">
          {SCENES.map((entry, index) => {
            const now = index === scene;
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-current={now ? "step" : undefined}
                  onClick={() => {
                    setScene(index);
                    setPlaying(false);
                  }}
                  className={`group relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    now ? "border-signal bg-signal-soft" : "border-transparent hover:border-line"
                  }`}
                >
                  <span className="flex items-baseline gap-2.5">
                    <span
                      className={`grid size-6 shrink-0 place-items-center rounded-full text-[0.75rem] font-semibold ${
                        now
                          ? "bg-signal text-on-signal"
                          : index < scene
                            ? "bg-success text-on-success"
                            : "bg-surface ring-1 ring-line"
                      }`}
                      aria-hidden="true"
                    >
                      {index < scene ? "✓" : index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold">{entry.title}</span>
                      {now && (
                        <span className="how-text mt-0.5 block text-[0.8125rem] text-pretty text-muted">
                          {entry.text}
                        </span>
                      )}
                    </span>
                  </span>
                  {now && playing && (
                    <span
                      key={`bar-${scene}`}
                      aria-hidden="true"
                      className="how-progress absolute bottom-0 left-0 h-0.5 bg-signal"
                      style={{ "--how-ms": `${SCENE_MS}ms` } as CSSProperties}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          onClick={() => setPlaying((value) => !value)}
          aria-pressed={playing}
          className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium hover:border-ink"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
            <path d={playing ? "M4 3h3v10H4zM9 3h3v10H9z" : "M4 2.5v11l9-5.5z"} />
          </svg>
          {playing ? "Pause the walkthrough" : "Play the walkthrough"}
        </button>
      </div>

      <figure
        className="min-w-0"
        aria-label={`Scene ${scene + 1} of ${SCENES.length}: ${current.title}`}
      >
        <div
          aria-hidden="true"
          className="relative h-[300px] overflow-hidden rounded-2xl border border-[#2a2f3a] bg-[#0f1219] font-mono text-[0.75rem] text-[#cbd5e1] shadow-xl sm:h-[320px]"
        >
          <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
            <span className="size-2.5 rounded-full bg-[#ef4444]" />
            <span className="size-2.5 rounded-full bg-[#f59e0b]" />
            <span className="size-2.5 rounded-full bg-[#22c55e]" />
            <span className="ml-2 truncate text-[0.6875rem] text-white/65">
              shelfwise — ticket SW-142
            </span>
          </div>
          <div key={current.id} className="how-scene absolute inset-x-0 top-9 bottom-0 p-4">
            {current.id === "ticket" && <TicketScene />}
            {current.id === "read" && <ReadScene />}
            {current.id === "change" && <ChangeScene />}
            {current.id === "test" && <TestScene />}
            {current.id === "explain" && <ExplainScene />}
          </div>
        </div>
        <figcaption className="sr-only">{current.text}</figcaption>
      </figure>
    </div>
  );
}

const delay = (ms: number) => ({ "--how-delay": `${ms}ms` }) as CSSProperties;

function Row({
  at,
  children,
  className = "",
}: {
  at: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`how-in ${className}`} style={delay(at)}>
      {children}
    </div>
  );
}

function TicketScene() {
  const tree = [
    "src/",
    "  routes/books.js",
    "  services/sort.js",
    "  db/books.json",
    "tests/ (hidden)",
    "README.md",
  ];
  return (
    <div className="grid h-full grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-3">
      <div className="space-y-1 rounded-lg border border-white/10 p-2.5">
        <p className="mb-1 text-[0.625rem] tracking-wide text-white/65">FILES</p>
        {tree.map((line, index) => (
          <Row key={line} at={120 + index * 140} className="truncate whitespace-pre text-[#93c5fd]">
            {line}
          </Row>
        ))}
      </div>
      <Row
        at={500}
        className="how-pop self-start rounded-lg border border-[#f59e0b]/50 bg-[#f59e0b]/10 p-3 font-sans"
      >
        <p className="text-[0.625rem] font-semibold text-[#fbbf24]">TICKET SW-142</p>
        <p className="mt-1 text-[0.8125rem] font-semibold text-white">Sort by pages is backwards</p>
        <p className="mt-1 text-[0.75rem] text-white/70">
          “Low to high” shows the longest books first, and the list on the home page changes too.
        </p>
        <p className="mt-2 inline-block rounded bg-white/10 px-1.5 py-0.5 text-[0.625rem] text-white/70">
          medium · 45 min
        </p>
      </Row>
    </div>
  );
}

function ReadScene() {
  const boxes = [
    ["Page", "BookList.jsx"],
    ["Route", "GET /books?sort="],
    ["Service", "sortBooks()"],
    ["Data", "books.json"],
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-2.5">
      {boxes.map(([kind, name], index) => (
        <Row key={kind} at={100 + index * 260} className="flex items-center gap-3">
          <span
            className={`how-box flex flex-1 items-center justify-between rounded-lg border px-3 py-2 ${index === 2 ? "border-[#f97316] bg-[#f97316]/10" : "border-white/15"}`}
            style={delay(1300 + index * 260)}
          >
            <span className="font-sans text-[0.75rem] text-white/60">{kind}</span>
            <span className="text-white">{name}</span>
          </span>
        </Row>
      ))}
      <Row at={1500} className="font-sans text-[0.75rem] text-[#fdba74]">
        The bug lives in the service: it sorts the data itself, so the home page changes too.
      </Row>
      <span className="how-packet absolute left-6 size-2.5 rounded-full bg-[#f97316] shadow-[0_0_12px_#f97316]" />
    </div>
  );
}

function ChangeScene() {
  return (
    <div className="flex h-full flex-col gap-2.5">
      <Row at={80} className="rounded-lg border border-white/10 p-2.5 font-sans text-[0.75rem]">
        <span className="text-[#fdba74]">Witty · Plan</span>
        <span className="text-white/80">
          {" "}
          — Sort a copy, never the list itself, and compare a − b for low to high.
        </span>
      </Row>
      <div className="rounded-lg border border-white/10 p-2.5 leading-relaxed">
        <p className="text-white/65">services/sort.js</p>
        <Row at={600} className="text-[#fca5a5]">
          - return books.sort((a, b) =&gt; b.pages - a.pages);
        </Row>
        <Row at={1300} className="how-type overflow-hidden whitespace-nowrap text-[#86efac]">
          + return [...books].sort((a, b) =&gt; a.pages - b.pages);
        </Row>
      </div>
      <Row at={2500} className="flex items-center gap-2 font-sans text-[0.75rem]">
        <span className="rounded bg-[#22c55e]/15 px-1.5 py-0.5 text-[#86efac]">You read it</span>
        <span className="text-white/70">Kept the change: copies first, then sorts ascending.</span>
      </Row>
    </div>
  );
}

function TestScene() {
  const tests: [string, boolean][] = [
    ["sorts low to high by pages", true],
    ["leaves the original list untouched", true],
    ["keeps equal books in order", true],
    ["handles an empty shelf", true],
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-2">
      <Row at={60} className="text-[#93c5fd]">
        $ npm test
      </Row>
      {tests.map(([name], index) => (
        <Row key={name} at={500 + index * 420} className="flex items-center gap-2">
          <span
            className="how-tick grid size-4 place-items-center rounded-full bg-[#22c55e] text-[0.625rem] font-bold text-[#0f1219]"
            style={delay(700 + index * 420)}
          >
            ✓
          </span>
          <span className="truncate">{name}</span>
        </Row>
      ))}
      <Row at={2400} className="mt-1 text-[#86efac]">
        4 hidden tests passing
      </Row>
    </div>
  );
}

function ExplainScene() {
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 font-sans">
      <Row
        at={80}
        className="max-w-[85%] self-start rounded-2xl rounded-bl-sm bg-white/10 px-3 py-2 text-[0.8125rem] text-white"
      >
        Why copy the array before sorting?
      </Row>
      <Row
        at={1100}
        className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-[#f97316]/20 px-3 py-2 text-[0.8125rem] text-white"
      >
        sort() changes the list in place, so the home page's order changed too.
      </Row>
      <Row
        at={2200}
        className="how-pop mt-1 flex items-center justify-between rounded-lg border border-[#22c55e]/40 bg-[#22c55e]/10 px-3 py-2"
      >
        <span className="text-[0.75rem] text-white/70">Round score</span>
        <span className="font-mono text-[1rem] font-semibold text-[#86efac]">92 / 100</span>
      </Row>
    </div>
  );
}
