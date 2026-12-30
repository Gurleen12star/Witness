import { again, Choice, concept, Slide } from "./kit";

const JUSTIFY = ["flex-start", "center", "space-between", "flex-end"] as const;
const ALIGN = ["stretch", "flex-start", "center", "flex-end"] as const;
const flexbox = concept<{
  j: (typeof JUSTIFY)[number];
  a: (typeof ALIGN)[number];
  d: "row" | "column";
}>({
  id: "flexbox",
  title: "Flexbox",
  blurb:
    "One line in the parent places all its children. Change the direction and both axes change their meaning.",
  formula: "justify-content: main axis;  align-items: cross axis",
  hint: "Switch to column, and see what justify-content does now.",
  language: "css",
  code: `.row {
  display: flex;
  flex-direction: row;       /* or column */
  justify-content: center;   /* along the axis */
  align-items: center;       /* across it */
  gap: 8px;
}`,
  goals: [
    ["Put everything in the middle", ({ j, a }) => j === "center" && a === "center"],
    [
      "Stack the boxes and send them to the bottom",
      ({ d, j }) => d === "column" && j === "flex-end",
    ],
  ],
  start: { j: "center", a: "center", d: "row" },
  lines: () => [3, 4, 5],
  View: ({ s, set }) => (
    <div className="grid gap-3">
      <div
        className="h-40 rounded-xl border-2 border-dashed border-line-strong bg-canvas p-2"
        style={{
          display: "flex",
          flexDirection: s.d,
          justifyContent: s.j,
          alignItems: s.a,
          gap: 8,
        }}
      >
        {["A", "B", "C"].map((name, i) => (
          <span
            key={name}
            className="grid min-h-8 min-w-10 place-items-center rounded-lg bg-signal px-2 text-[0.875rem] font-semibold text-on-signal"
            style={{ paddingBlock: 3 + i * 5 }}
          >
            {name}
          </span>
        ))}
      </div>
      <Choice
        label="flex-direction"
        options={["row", "column"] as const}
        value={s.d}
        onChange={(d) => set({ ...s, d })}
      />
      <Choice
        label="justify-content"
        options={JUSTIFY}
        value={s.j}
        onChange={(j) => set({ ...s, j })}
      />
      <Choice label="align-items" options={ALIGN} value={s.a} onChange={(a) => set({ ...s, a })} />
    </div>
  ),
  call: ({ d }) => `flex-direction: ${d}`,
  out: ({ j, a }) => `justify-content: ${j};  align-items: ${a};`,
});

const box = concept<{ p: number; b: number; m: number; sizing: "content-box" | "border-box" }>({
  id: "box-model",
  title: "The box model",
  blurb:
    "You asked for 160 px. Whether padding and border are added on top depends on one property.",
  formula: "content-box: width + 2·padding + 2·border",
  hint: "Switch box-sizing and read the real width.",
  language: "css",
  code: `.card {
  box-sizing: border-box;
  width: 160px;
  padding: 16px;
  border: 4px solid;
  margin: 12px;
}`,
  goals: [
    [
      "Make the real width exactly 200 px",
      ({ sizing, p, b }) => sizing === "content-box" && 160 + 2 * p + 2 * b === 200,
    ],
    [
      "Keep it at 160 px whatever the padding",
      ({ sizing, p }) => sizing === "border-box" && p > 16,
    ],
  ],
  start: { p: 16, b: 4, m: 12, sizing: "content-box" },
  lines: ({ sizing }) => (sizing === "border-box" ? [2, 3] : [3, 4, 5]),
  View: ({ s, set }) => {
    const real = s.sizing === "border-box" ? 160 : 160 + 2 * s.p + 2 * s.b;
    return (
      <div className="grid gap-3">
        <div className="grid min-h-40 place-items-center overflow-hidden rounded-xl bg-surface-strong">
          <div className="border border-dashed border-muted" style={{ padding: s.m }}>
            <div
              className="grid place-items-center border-signal bg-signal-soft text-[0.75rem]"
              style={{
                width: real,
                borderWidth: s.b,
                borderStyle: "solid",
                padding: s.p,
                boxSizing: "border-box",
              }}
            >
              <span className="grid w-full place-items-center bg-canvas py-2 font-mono">
                content {real - 2 * s.p - 2 * s.b}
              </span>
            </div>
          </div>
        </div>
        <Choice
          label="box-sizing"
          options={["content-box", "border-box"] as const}
          value={s.sizing}
          onChange={(sizing) => set({ ...s, sizing })}
        />
        <div className="grid grid-cols-3 gap-3">
          <Slide label="padding" min={0} max={32} value={s.p} onChange={(p) => set({ ...s, p })} />
          <Slide label="border" min={0} max={12} value={s.b} onChange={(b) => set({ ...s, b })} />
          <Slide label="margin" min={0} max={24} value={s.m} onChange={(m) => set({ ...s, m })} />
        </div>
      </div>
    );
  },
  call: () => "card.offsetWidth",
  out: ({ sizing, p, b }) => `${String(sizing === "border-box" ? 160 : 160 + 2 * p + 2 * b)}`,
});

const LOOP = [
  {
    say: "The script runs first, to its end.",
    stack: ["script"],
    micro: [],
    macro: [],
    out: ["1"],
    line: [1],
  },
  {
    say: "setTimeout hands its function to the timers. It isn't run now, even with 0 ms.",
    stack: ["script"],
    micro: [],
    macro: ["timeout"],
    out: ["1"],
    line: [2],
  },
  {
    say: "The promise's function waits in the microtask queue.",
    stack: ["script"],
    micro: ["then"],
    macro: ["timeout"],
    out: ["1"],
    line: [3],
  },
  {
    say: "The last line of the script prints 4.",
    stack: ["script"],
    micro: ["then"],
    macro: ["timeout"],
    out: ["1", "4"],
    line: [4],
  },
  {
    say: "The stack is empty: all microtasks go before any timer.",
    stack: ["then"],
    micro: [],
    macro: ["timeout"],
    out: ["1", "4", "3"],
    line: [3],
  },
  {
    say: "Only now does the timer's function get its turn.",
    stack: ["timeout"],
    micro: [],
    macro: [],
    out: ["1", "4", "3", "2"],
    line: [2],
  },
] as const;
const loop = concept<{ at: number }>({
  id: "event-loop",
  title: "The event loop",
  blurb: "JavaScript has one hand. The stack empties first, then all promises, then one timer.",
  formula: "stack → microtasks → one task → repeat",
  hint: "Guess the order before you press Play.",
  language: "javascript",
  code: `console.log(1);
setTimeout(() => console.log(2), 0);
Promise.resolve().then(() => console.log(3));
console.log(4);`,
  goals: [["Reach the last line of the output", ({ at }) => at === LOOP.length - 1]],
  start: { at: 0 },
  every: 1900,
  tick: ({ at }) => ({ at: (at + 1) % LOOP.length }),
  lines: ({ at }) => [...(LOOP[at]?.line ?? [])],
  View: ({ s, set }) => {
    const now = LOOP[s.at] ?? LOOP[0];
    return (
      <div className="grid gap-3">
        <div className="grid grid-cols-3 gap-2 text-[0.8125rem]">
          {(
            [
              ["Call stack", now.stack],
              ["Microtasks", now.micro],
              ["Timers", now.macro],
            ] as const
          ).map(([name, items]) => (
            <div
              key={name}
              className="grid min-h-24 content-start gap-1.5 rounded-xl border border-line-strong p-2"
            >
              <p className="text-[0.75rem] text-muted">{name}</p>
              {items.map((item) => (
                <span
                  key={item}
                  className="rounded-md bg-signal px-2 py-1 font-mono text-[0.75rem] text-on-signal"
                >
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
        <p className="min-h-10 text-[0.875rem]">{now.say}</p>
        <div className="flex gap-2">
          <button
            type="button"
            className={again}
            disabled={s.at === 0}
            onClick={() => set({ at: s.at - 1 })}
          >
            Back
          </button>
          <button
            type="button"
            className={again}
            disabled={s.at === LOOP.length - 1}
            onClick={() => set({ at: s.at + 1 })}
          >
            Next
          </button>
        </div>
      </div>
    );
  },
  call: () => "node loop.js",
  out: ({ at }) => (LOOP[at]?.out ?? []).join(" "),
});

const CASES = {
  "Order saved": [201, "Created", 4],
  "Id doesn't exist": [404, "Not Found", 6],
  "Not logged in": [401, "Unauthorized", 2],
  "Not your order": [403, "Forbidden", 7],
  "Quantity is −2": [422, "Unprocessable", 3],
  "Database is down": [500, "Server Error", 8],
} as const;
type Case = keyof typeof CASES;
const status = concept<{ kind: Case }>({
  id: "http-status",
  title: "Which status code?",
  blurb:
    "The first digit says whose turn it is: 2 it worked, 4 the client must change something, 5 the server failed.",
  formula: "2xx done;  4xx your mistake;  5xx our mistake",
  hint: "Think of the code first, then choose the case.",
  language: "javascript",
  code: `app.post("/orders", async (req, res) => {
  if (!req.user) return res.sendStatus(401);
  if (req.body.quantity < 1) return res.sendStatus(422);
  try { res.status(201).json(await save(req)); }
  catch (error) {
    if (error.code === "MISSING") return res.sendStatus(404);
    if (error.code === "NOT_YOURS") return res.sendStatus(403);
    res.sendStatus(500);
  }
});`,
  goals: [
    ["Find the code for a stranger", ({ kind }) => CASES[kind][0] === 401],
    ["Find the code that is our own fault", ({ kind }) => CASES[kind][0] === 500],
  ],
  start: { kind: "Order saved" },
  lines: ({ kind }) => [CASES[kind][2]],
  View: ({ s, set }) => {
    const [code, name] = CASES[s.kind];
    return (
      <div className="grid gap-4">
        <Choice
          label="What happened"
          options={Object.keys(CASES) as Case[]}
          value={s.kind}
          onChange={(kind) => set({ kind })}
        />
        <p className="text-center">
          <span
            className={`block font-mono text-[3rem] leading-none font-semibold ${code < 300 ? "text-success" : "text-signal-strong"}`}
          >
            {code}
          </span>
          <span className="mt-1 block text-[0.9375rem]">{name}</span>
        </p>
      </div>
    );
  },
  call: () => "POST /orders",
  out: ({ kind }) => `HTTP/1.1 ${String(CASES[kind][0])} ${CASES[kind][1]}`,
});

export const WEB = [flexbox, box, loop, status];
