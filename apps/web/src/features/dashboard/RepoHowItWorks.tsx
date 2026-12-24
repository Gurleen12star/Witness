import { delay } from "./film-delay";
import { Film, Row, type FilmScene } from "./Film";

const SCENES: FilmScene[] = [
  {
    id: "ticket",
    title: "Question the client",
    text: "You get a ticket with gaps in it, as in real life. Ask, and the client answers.",
    view: () => <TicketScene />,
  },
  {
    id: "play",
    title: "Use it before you change it",
    text: "The app and its server run right in the page. Click, send requests, and see the problem yourself.",
    view: () => <PlayScene />,
  },
  {
    id: "read",
    title: "Draw your design",
    text: "On the whiteboard: which part does what, and how a request travels through them.",
    view: () => <ReadScene />,
  },
  {
    id: "change",
    title: "Build it beside an assistant",
    text: "A real editor, and an assistant that's sometimes wrong. You read every line before you keep it.",
    view: () => <ChangeScene />,
  },
  {
    id: "test",
    title: "Prove it with tests",
    text: "Run the tests, write your own cases, then face the hidden ones.",
    view: () => <TestScene />,
  },
  {
    id: "explain",
    title: "Defend it",
    text: "Why like this, and what breaks at scale? Your answers are marked, point by point.",
    view: () => <ExplainScene />,
  },
];

/**
 * How a repo round works, as a short film in six scenes that plays by itself and can be stepped
 * through: the client, the live app, the whiteboard, the change, the tests and the defence. With
 * reduced motion it doesn't play by itself; every scene is still a click away.
 */
export function RepoHowItWorks() {
  return <Film scenes={SCENES} bar="ShelfWise, ticket SW-142" label="How a repo round works" />;
}

function TicketScene() {
  return (
    <div className="grid h-full content-start gap-2.5 font-sans">
      <Row at={80} className="how-pop rounded-lg border border-[#f59e0b]/50 bg-[#f59e0b]/10 p-3">
        <p className="text-[0.8125rem] font-semibold text-white">Sort the books by pages</p>
        <p className="mt-1 text-[0.75rem] text-white/75">
          Today “low to high” shows the longest first, and the home page changes too.
        </p>
      </Row>
      <Row
        at={900}
        className="max-w-[80%] justify-self-end rounded-lg bg-[#f97316] px-3 py-2 text-[0.75rem] text-black"
      >
        What if two books have the same number of pages?
      </Row>
      <Row
        at={1900}
        className="max-w-[80%] justify-self-start rounded-lg bg-white/10 px-3 py-2 text-[0.75rem] text-white"
      >
        By id, please. Otherwise rows jump about when someone reloads.
      </Row>
      <Row at={2800} className="text-[0.75rem] text-[#fdba74]">
        That rule wasn&apos;t in the ticket, and a hidden test checks it.
      </Row>
    </div>
  );
}

function PlayScene() {
  const calls = [
    ["GET", "/api/books", "200"],
    ["GET", "/api/books?sort=pages", "200"],
    ["GET", "/api/books", "200"],
  ];
  return (
    <div className="grid h-full grid-cols-2 gap-3">
      <div className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-[#fafaf9] font-sans text-[#1c1917]">
        <p className="border-b border-black/10 px-2.5 py-1.5 text-[0.6875rem] text-[#57534e]">
          localhost:5173
        </p>
        <div className="grid gap-1.5 p-2.5">
          {["Night Train to Goa", "Paper Boats", "Inside the Cell"].map((name, i) => (
            <Row
              key={name}
              at={200 + i * 380}
              className="truncate rounded-md border border-black/10 bg-white px-2 py-1.5 text-[0.75rem]"
            >
              {name}
            </Row>
          ))}
        </div>
      </div>
      <div className="min-w-0 rounded-lg border border-white/10 p-2.5">
        <p className="mb-2 font-sans text-[0.75rem] text-white/75">Between them</p>
        {calls.map(([method, path, status], i) => (
          <Row key={i} at={500 + i * 800} className="flex min-w-0 gap-2 py-1">
            <span className="text-[#93c5fd]">{method}</span>
            <span className="min-w-0 flex-1 truncate">{path}</span>
            <span className="text-[#86efac]">{status}</span>
          </Row>
        ))}
        <Row at={2700} className="mt-2 font-sans text-[0.75rem] text-[#fdba74]">
          The third answer is in the wrong order. There&apos;s the bug.
        </Row>
      </div>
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
        <span className="text-[#fdba74]">Plan: </span>
        <span className="text-white/80">
          Sort a copy, never the list itself, and compare a − b for low to high.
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
