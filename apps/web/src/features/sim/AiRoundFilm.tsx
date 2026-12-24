import { delay } from "../dashboard/film-delay";
import { Film, Row, type FilmScene } from "../dashboard/Film";

/**
 * How an AI repo round works, told through one made-up job from start to end: a shop's assistant
 * promises refunds it shouldn't. Each scene is the screen a student will meet, playing itself.
 */
const SCENES: FilmScene[] = [
  {
    id: "client",
    title: "Meet the client",
    text: "A real-sounding problem with something left out. Ask, and the client answers.",
    view: () => (
      <div className="grid h-full content-center gap-2.5">
        <Bubble at={100} from="them">
          Our chat assistant is promising refunds after 30 days. Please fix it.
        </Bubble>
        <Bubble at={1000} from="me">
          What is the rule, and where is it written down?
        </Bubble>
        <Bubble at={2000} from="them">
          Seven days. It&apos;s on the policy page, but sale items are never refunded.
        </Bubble>
        <Row at={2900} className="text-[0.8125rem] font-medium text-signal">
          The sale rule wasn&apos;t in the ticket. You got it by asking.
        </Row>
      </div>
    ),
  },
  {
    id: "data",
    title: "Read the data",
    text: "The files the company would give you, with their traps left in.",
    view: () => (
      <div className="flex h-full flex-col justify-center">
        <p className="mb-2 font-mono text-[0.75rem] text-muted">chats.csv</p>
        <div className="overflow-hidden rounded-lg border border-line">
          <div className="grid grid-cols-[1fr_4rem_5.5rem] bg-surface px-3 py-2 font-medium">
            <span>question</span>
            <span>days</span>
            <span>answer</span>
          </div>
          {(
            [
              ["Can I return this shirt?", "3", "yes", false],
              ["Refund for my sale shoes?", "2", "yes", true],
              ["I bought it last month", "31", "yes", true],
              ["Wrong size, please help", "6", "yes", false],
            ] as const
          ).map(([question, days, answer, wrong], i) => (
            <Row
              key={question}
              at={200 + i * 260}
              className={`grid grid-cols-[1fr_4rem_5.5rem] border-t border-line px-3 py-2 ${wrong ? "film-mark" : ""}`}
            >
              <span className="truncate">{question}</span>
              <span className="tabular-nums">{days}</span>
              <span className={wrong ? "font-semibold text-signal" : ""}>{answer}</span>
            </Row>
          ))}
        </div>
        <Row at={2300} className="mt-3 text-[0.8125rem] font-medium text-signal">
          Two answers break the rules. Now you know what &quot;wrong&quot; looks like.
        </Row>
      </div>
    ),
  },
  {
    id: "examples",
    title: "Study the examples",
    text: "What goes in, what should come out, and one answer that only looks right.",
    view: () => (
      <div className="grid h-full content-center gap-3">
        <Row at={150} className="grid grid-cols-[1fr_1.5rem_1fr] items-center gap-2">
          <Card label="Goes in">Shoes from the sale, day 2</Card>
          <Join />
          <Card label="Comes out" tone="good">
            No refund. An exchange is fine.
          </Card>
        </Row>
        <Row at={1300} className="grid grid-cols-[1fr_1.5rem_1fr] items-center gap-2">
          <Card label="Goes in">Shoes from the sale, day 2</Card>
          <Join />
          <Card label="Looks right, isn't" tone="bad">
            Yes! It&apos;s within 7 days.
          </Card>
        </Row>
        <Row at={2500} className="text-[0.8125rem] text-muted">
          It used one rule and forgot the other. That&apos;s the mistake to design against.
        </Row>
      </div>
    ),
  },
  {
    id: "playground",
    title: "Try it in the playground",
    text: "Run different prompts before writing code, and watch each step of the answer.",
    view: () => (
      <div className="grid h-full content-center gap-3">
        <Row at={100} className="flex gap-2">
          <span className="rounded-md border border-line px-2.5 py-1.5 text-muted">Prompt 1</span>
          <span className="rounded-md bg-ink px-2.5 py-1.5 font-medium text-canvas">Prompt 2</span>
        </Row>
        <Row at={400} className="rounded-lg border border-line bg-surface p-3 font-mono">
          Answer only from the policy below.
          <span
            className="how-type block overflow-hidden whitespace-nowrap text-signal"
            style={delay(900)}
          >
            Check every rule before you say yes.
          </span>
        </Row>
        <div className="grid gap-1.5">
          {["Reads the question", "Finds both rules", "Answers: no refund"].map((step, i) => (
            <Row key={step} at={1900 + i * 500} className="flex items-center gap-2.5">
              <span className="size-2.5 rounded-full bg-success" />
              <span>{step}</span>
              <span className="ml-auto font-mono text-muted tabular-nums">
                {[12, 86, 24][i]} tokens
              </span>
            </Row>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "board",
    title: "Draw it on the whiteboard",
    text: "Place the parts, join them with arrows, and see which part is still missing.",
    view: () => <BoardScene />,
  },
  {
    id: "build",
    title: "Build it beside an assistant",
    text: "A real editor with an AI beside it. It's sometimes wrong, so you read every line.",
    view: () => (
      <div className="grid h-full content-center gap-2.5">
        <Row at={100} className="rounded-lg border border-line p-3 font-mono leading-relaxed">
          <span className="block text-muted">def can_refund(days, sale):</span>
          <span
            className="how-in block text-[#b91c1c] line-through dark:text-[#f87171]"
            style={delay(700)}
          >
            {"    "}return days &lt;= 7
          </span>
          <span
            className="how-type block overflow-hidden whitespace-nowrap text-success"
            style={delay(1500)}
          >
            {"    "}return days &lt;= 7 and not sale
          </span>
        </Row>
        <Row at={2600} className="flex items-center gap-2">
          <span className="rounded-md bg-success-soft px-2 py-1 font-medium text-ink ring-1 ring-success">
            You kept this
          </span>
          <span className="text-muted">after checking the sale rule was in it.</span>
        </Row>
      </div>
    ),
  },
  {
    id: "test",
    title: "Prove it with tests",
    text: "Your own cases first, then hidden ones you haven't seen.",
    view: () => (
      <div className="grid h-full content-center gap-2">
        {[
          "Day 3, normal item: refund",
          "Day 8, normal item: no refund",
          "Day 2, sale item: no refund",
          "Day 7 exactly: refund",
        ].map((name, i) => (
          <Row
            key={name}
            at={200 + i * 480}
            className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2"
          >
            <span
              className="how-tick grid size-5 shrink-0 place-items-center rounded-full bg-success text-[0.6875rem] font-bold text-on-success"
              style={delay(420 + i * 480)}
            >
              ✓
            </span>
            <span className="truncate">{name}</span>
            {i === 3 && <span className="ml-auto text-muted">hidden</span>}
          </Row>
        ))}
      </div>
    ),
  },
  {
    id: "report",
    title: "Defend it, then see your report",
    text: "Answer the interviewer's questions. A timed round ends with a score and what to fix.",
    view: () => (
      <div className="grid h-full content-center gap-3">
        <Bubble at={100} from="them">
          What happens when the policy page changes?
        </Bubble>
        <Bubble at={1000} from="me">
          The rules are read from the page each night, and a test fails if one goes missing.
        </Bubble>
        <Row at={2000} className="how-pop rounded-lg border border-success bg-success-soft p-3">
          <span className="flex items-baseline justify-between">
            <span className="font-medium">Your score</span>
            <span className="font-mono text-[1.25rem] font-semibold">84 / 100</span>
          </span>
          <span className="mt-1 block text-muted">
            Strong tests. Next time, ask about sale items sooner.
          </span>
        </Row>
      </div>
    ),
  },
];

export function AiRoundFilm() {
  return (
    <Film
      scenes={SCENES}
      bar="A repo round, from the first message to the report"
      label="How a repo round works"
      look="page"
    />
  );
}

function Bubble({
  at,
  from,
  children,
}: {
  at: number;
  from: "me" | "them";
  children: string | string[];
}) {
  return (
    <Row
      at={at}
      className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 text-[0.8125rem] leading-snug ${
        from === "me"
          ? "justify-self-end rounded-br-sm bg-signal text-on-signal"
          : "justify-self-start rounded-bl-sm bg-surface-strong text-ink"
      }`}
    >
      {children}
    </Row>
  );
}

function Card({
  label,
  tone = "plain",
  children,
}: {
  label: string;
  tone?: "plain" | "good" | "bad";
  children: string | string[];
}) {
  return (
    <div
      className={`min-w-0 rounded-lg border p-3 ${
        tone === "good"
          ? "border-success bg-success-soft"
          : tone === "bad"
            ? "border-dashed border-signal bg-signal-soft"
            : "border-line"
      }`}
    >
      <p className="text-[0.6875rem] text-muted">{label}</p>
      <p className="mt-1 text-[0.8125rem] leading-snug">{children}</p>
    </div>
  );
}

const Join = () => (
  <svg
    viewBox="0 0 24 12"
    className="w-6 text-muted"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
  >
    <path d="M1 6h20M16 1.5 21 6l-5 4.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function BoardScene() {
  const parts = [
    { x: 10, y: 92, label: "Customer", kind: "user", at: 100 },
    { x: 118, y: 92, label: "Chat app", kind: "app", at: 500 },
    { x: 230, y: 30, label: "Policy page", kind: "data", at: 900 },
    { x: 230, y: 154, label: "Model", kind: "model", at: 1300 },
    { x: 118, y: 200, label: "Rule check", kind: "check", at: 2600 },
  ] as const;
  const joins = [
    ["M88 110 H114", 700],
    ["M196 102 C214 96 214 52 226 50", 1100],
    ["M196 118 C214 126 214 168 226 172", 1500],
    ["M226 182 C206 190 210 212 200 216", 2900],
  ] as const;
  return (
    <div className="flex h-full flex-col justify-center">
      <svg viewBox="0 0 318 246" className="max-h-[82%] w-full" fill="none">
        <defs>
          <marker
            id="film-tip"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M1 1L9 5L1 9z" fill="var(--muted)" />
          </marker>
        </defs>
        {joins.map(([d, at]) => (
          <path
            key={d}
            d={d}
            className="how-in"
            style={delay(at)}
            stroke="var(--muted)"
            strokeWidth="1.6"
            markerEnd="url(#film-tip)"
          />
        ))}
        {parts.map((part) => (
          <g
            key={part.label}
            className="how-in board-part-ink"
            data-kind={part.kind}
            style={delay(part.at)}
          >
            <rect
              x={part.x}
              y={part.y}
              width="78"
              height="36"
              rx="8"
              fill={`color-mix(in srgb, var(--part) 12%, var(--canvas))`}
              stroke="var(--part)"
              strokeWidth="1.6"
            />
            <text
              x={part.x + 39}
              y={part.y + 22}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="var(--ink)"
            >
              {part.label}
            </text>
          </g>
        ))}
      </svg>
      <Row at={2700} className="mt-1 text-[0.8125rem] font-medium text-signal">
        The check was missing: nothing stopped a wrong yes. Now something does.
      </Row>
    </div>
  );
}
