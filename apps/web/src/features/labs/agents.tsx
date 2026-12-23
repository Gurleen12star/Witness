import { useMemo, useState } from "react";
import { Axes, Canvas, Choice, Readout, Slider } from "./kit";
import { INK, at, clamp, fmt, plot, seeded } from "./math";
import { Machine } from "./player";
import { usePlayer } from "./use-player";

const mono = "var(--font-mono, monospace)";

/** A labelled box on a workflow drawing. */
function Box({
  x,
  y,
  w = 96,
  h = 44,
  title,
  note,
  on,
  color = INK.a,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  title: string;
  note?: string;
  on: boolean;
  color?: string;
}) {
  return (
    <g className="lab-move">
      <rect x={x} y={y} width={w} height={h} rx={11} fill={INK.canvas} />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={11}
        fill={color}
        fillOpacity={on ? 0.2 : 0.03}
        stroke={on ? color : INK.strong}
        strokeWidth={on ? 2.5 : 1.25}
      />
      <text
        x={x + w / 2}
        y={y + (note ? 19 : h / 2 + 4)}
        textAnchor="middle"
        fontSize="12"
        fontWeight="600"
        fill={INK.ink}
      >
        {title}
      </text>
      {note && (
        <text x={x + w / 2} y={y + 33} textAnchor="middle" fontSize="9.5" fill={INK.muted}>
          {note}
        </text>
      )}
    </g>
  );
}
function Wire({ d, on, back }: { d: string; on: boolean; back?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={on ? (back ? INK.c : INK.a) : INK.strong}
      strokeWidth={on ? 3 : 1.5}
      strokeDasharray={on ? "7 5" : ""}
      strokeLinecap="round"
      className={on ? "lab-flow" : ""}
    />
  );
}

/* ------------------------------------------------------------------------ Agent loop */

type Turn = { at: "think" | "tool" | "see" | "done"; say: string; log: string };
const LOOPS: Record<"good" | "broken", Turn[]> = {
  good: [
    {
      at: "think",
      say: "The agent reads the request: “My biryani never came. I want my money back.” It decides to look up the order first.",
      log: "think: I need the order",
    },
    {
      at: "tool",
      say: "It doesn't guess. It asks for a tool by name, with an input. Our code runs the tool, not the model.",
      log: 'call: get_order("W-204")',
    },
    {
      at: "see",
      say: "The tool's answer goes back into the conversation. Now the agent knows something it didn't.",
      log: "saw: paid ₹340, not delivered",
    },
    {
      at: "think",
      say: "Think again, with the new fact. Before paying money it should check the rule.",
      log: "think: check refund policy",
    },
    {
      at: "tool",
      say: "Second tool. Each one does a single job, so it's easy to test and hard to misuse.",
      log: 'call: get_policy("not delivered")',
    },
    {
      at: "see",
      say: "The policy says a full refund is allowed up to ₹500 without a person.",
      log: "saw: full refund up to ₹500",
    },
    {
      at: "done",
      say: "Nothing left to find out, so it stops and answers, naming the order and the rule it used.",
      log: "answer: refund ₹340",
    },
  ],
  broken: [
    {
      at: "think",
      say: "Same request. But this agent has no step limit, and its tool returns a vague error.",
      log: "think: I need the order",
    },
    {
      at: "tool",
      say: "It calls the tool with the customer's name, not an order number.",
      log: 'call: get_order("Asha")',
    },
    {
      at: "see",
      say: "The tool only says “error”. It doesn't say what was wrong, so the agent learns nothing.",
      log: "saw: error",
    },
    {
      at: "think",
      say: "With no new fact, the agent has the same thought again.",
      log: "think: I need the order",
    },
    {
      at: "tool",
      say: "So it makes the same call again. You pay for every round.",
      log: 'call: get_order("Asha")',
    },
    { at: "see", say: "Same error. This would go on forever.", log: "saw: error" },
    {
      at: "done",
      say: "What fixes it: a limit on steps, errors that say what to do (“give an order number like W-204”), and stopping when a call repeats.",
      log: "stopped by us, not by the agent",
    },
  ],
};
/** Think, act, look, repeat: the loop inside every agent, and the way it gets stuck. */
export function AgentLoopLab() {
  const [kind, setKind] = useState<"good" | "broken">("good");
  const turns = LOOPS[kind];
  const player = usePlayer(turns.length, 1900);
  const turn = turns[player.step] ?? turns[0];
  const place = turn?.at ?? "think";
  return (
    <Machine
      stage={
        <Canvas w={450} h={250} label={turn?.log ?? ""}>
          <Wire d="M118,52C160,20 196,20 236,46" on={place === "tool"} />
          <Wire d="M282,82C286,120 250,146 206,148" on={place === "see"} back />
          <Wire d="M112,146C78,140 62,116 66,84" on={place === "think" && player.step > 0} back />
          <Wire d="M44,84V194H92" on={place === "done"} />
          <Box x={18} y={38} title="Think" note="the model" on={place === "think"} color={INK.b} />
          <Box x={236} y={38} title="Act" note="a tool runs" on={place === "tool"} />
          <Box
            x={112}
            y={126}
            title="Look"
            note="read the result"
            on={place === "see"}
            color={INK.c}
          />
          <Box
            x={92}
            y={190}
            w={116}
            title="Answer"
            on={place === "done"}
            color={kind === "good" ? INK.c : INK.a}
          />
          <g transform="translate(348,20)">
            <rect x={0} y={0} width={94} height={0} />
          </g>
          <g fontFamily={mono} fontSize="9.5">
            {turns.slice(0, player.step + 1).map((t, i) => (
              <text
                key={i}
                x={238}
                y={112 + i * 19}
                fill={i === player.step ? INK.ink : INK.muted}
                fontWeight={i === player.step ? 700 : 400}
              >
                {i + 1}. {t.log}
              </text>
            ))}
          </g>
        </Canvas>
      }
      player={player}
      say={turn?.say}
      controls={
        <Choice
          label="Agent"
          value={kind}
          options={[
            { id: "good", label: "Works" },
            { id: "broken", label: "Stuck in a loop" },
          ]}
          onChange={(v) => {
            setKind(v);
            player.go(0);
          }}
        />
      }
      readouts={
        <>
          <Readout
            label="Model calls"
            value={String(
              turns
                .slice(0, player.step + 1)
                .filter((t) => t.at === "think" || (t.at === "done" && kind === "good")).length,
            )}
            tone="b"
          />
          <Readout
            label="Tool calls"
            value={String(turns.slice(0, player.step + 1).filter((t) => t.at === "tool").length)}
            tone="a"
          />
        </>
      }
      code={{
        lines: [
          "for step in range(MAX_STEPS):",
          "    reply = llm.decide(history, tools)",
          "    if reply.is_final: return reply.text",
          "    result = tools[reply.tool](**reply.args)",
          "    history.append(result)",
        ],
        active: { think: 1, tool: 3, see: 4, done: kind === "good" ? 2 : 0 }[place],
      }}
    />
  );
}

const CHAT = [
  { who: "Asha", t: "Hi, I'm Asha. I'm allergic to peanuts.", keep: "Asha is allergic to peanuts" },
  { who: "Bot", t: "Noted! How can I help?" },
  { who: "Asha", t: "I need a birthday cake for Saturday.", keep: "Needs a cake for Saturday" },
  { who: "Bot", t: "Chocolate or fruit?" },
  { who: "Asha", t: "Fruit. For 12 people.", keep: "Fruit cake, 12 people" },
  { who: "Bot", t: "Any message on it?" },
  { who: "Asha", t: "Happy 60th, Papa.", keep: "Message: Happy 60th, Papa" },
  { who: "Asha", t: "So, what do you suggest?" },
] as const;
/** What fits in a model's short memory, and what a notebook on the side can save. */
export function AgentMemoryLab() {
  const [window, setWindow] = useState(4);
  const [notes, setNotes] = useState<"off" | "on">("off");
  const player = usePlayer(CHAT.length, 1000);
  const n = player.step + 1;
  const from = Math.max(0, n - window);
  const saved = CHAT.slice(0, n).flatMap((m) => ("keep" in m ? [m.keep] : []));
  const knows = notes === "on" || from === 0;
  const done = player.step === CHAT.length - 1;
  return (
    <Machine
      stepName="message"
      stage={
        <Canvas
          w={450}
          h={252}
          label={`The model can see ${n - from} messages. It ${knows ? "remembers" : "has forgotten"} the allergy`}
        >
          {CHAT.slice(0, n).map((m, i) => {
            const seen = i >= from;
            const mine = m.who === "Asha";
            return (
              <g key={i} opacity={seen ? 1 : 0.28} className="lab-move">
                <rect
                  x={mine ? 40 : 14}
                  y={10 + i * 29}
                  width={218}
                  height={24}
                  rx={9}
                  fill={mine ? INK.b : INK.strong}
                  fillOpacity={mine ? 0.16 : 0.25}
                />
                <text
                  x={mine ? 50 : 24}
                  y={26 + i * 29}
                  fontSize="10.5"
                  fill={INK.ink}
                  textDecoration={seen ? "" : "line-through"}
                >
                  {m.t}
                </text>
              </g>
            );
          })}
          <rect
            x={8}
            y={6 + from * 29}
            width={256}
            height={(n - from) * 29 + 3}
            rx={12}
            fill="none"
            stroke={INK.a}
            strokeWidth={2.25}
            className="lab-move"
          />
          <g opacity={notes === "on" ? 1 : 0.25}>
            <rect
              x={288}
              y={10}
              width={152}
              height={134}
              rx={10}
              fill={INK.c}
              fillOpacity={0.1}
              stroke={INK.c}
              strokeWidth={1.5}
            />
            <text x={298} y={28} fontSize="11" fontWeight="600" fill={INK.ink}>
              Notebook
            </text>
            {notes === "on" &&
              saved.map((k, i) => (
                <text key={k} x={298} y={50 + i * 22} fontSize="9.6" fill={INK.ink}>
                  {k}
                </text>
              ))}
          </g>
          {done && (
            <g>
              <rect
                x={288}
                y={158}
                width={152}
                height={80}
                rx={12}
                fill={knows ? INK.c : INK.a}
                fillOpacity={0.15}
                stroke={knows ? INK.c : INK.a}
                strokeWidth={2}
              />
              <text x={300} y={180} fontSize="11" fontWeight="600" fill={INK.ink}>
                {knows ? "Mango cake," : "Mango cake with"}
              </text>
              <text x={300} y={197} fontSize="11" fontWeight="600" fill={INK.ink}>
                {knows ? "no peanuts, for 12" : "peanut brittle on top"}
              </text>
              <text x={300} y={220} fontSize="10" fill={INK.muted}>
                {knows ? "Safe." : "Dangerous."}
              </text>
            </g>
          )}
        </Canvas>
      }
      player={player}
      say={
        !done ? (
          <>
            The orange frame is all the model can see right now. Older messages slide out as new
            ones come in.
          </>
        ) : knows ? (
          <>
            {notes === "on"
              ? "The allergy left the window, but it was written in the notebook, which is read every time."
              : "The window is big enough to hold it all. That works until the chat gets longer, and it costs more."}
          </>
        ) : (
          <>
            The allergy was in the first message, which slid out of the window. The model never
            lied. It simply couldn't see it.
          </>
        )
      }
      controls={
        <>
          <Slider
            label="Messages the model can see"
            value={window}
            min={2}
            max={8}
            step={1}
            digits={0}
            onChange={setWindow}
          />
          <Choice
            label="Notebook (long-term memory)"
            value={notes}
            options={[
              { id: "off", label: "No notebook" },
              { id: "on", label: "Write facts down" },
            ]}
            onChange={setNotes}
          />
        </>
      }
      readouts={
        <>
          <Readout label="In the window" value={`${n - from} of ${n}`} tone="a" />
          <Readout
            label="Knows the allergy"
            value={knows ? "Yes" : "No"}
            tone={knows ? "c" : "a"}
          />
        </>
      }
    />
  );
}

const MCP_STEPS = [
  {
    d: 1,
    a: "Hello, I speak MCP",
    say: "The app opens a connection and says which version of the protocol it speaks.",
  },
  {
    d: -1,
    a: "Hello, so do I",
    say: "The server answers with what it offers: tools, files to read, or ready-made prompts.",
  },
  {
    d: 1,
    a: "tools/list",
    say: "The app asks what the tools are. Nobody typed them into the app by hand.",
  },
  {
    d: -1,
    a: "find_train(from, to, date)",
    say: "Each tool comes with a name, a description and the exact inputs it takes. The model reads these to choose.",
  },
  {
    d: 1,
    a: 'tools/call find_train("Pune", "Delhi")',
    say: "The model picks a tool and the app sends the call. A good app asks the user first if the tool can change something.",
  },
  {
    d: -1,
    a: "3 trains, first at 15:15",
    say: "The result comes back as text the model can use. Swap in another MCP server and the app needs no new code.",
  },
];
/** An app and a tool server meeting for the first time. */
export function McpLab() {
  const player = usePlayer(MCP_STEPS.length + 1, 1700);
  const s = player.step;
  const now = MCP_STEPS[s - 1];
  return (
    <Machine
      stage={
        <Canvas w={450} h={250} label={now ? now.a : "An app and an MCP server, not yet connected"}>
          <Box
            x={12}
            y={14}
            w={104}
            title="Your AI app"
            note="MCP client"
            on={Boolean(now && now.d > 0)}
            color={INK.b}
          />
          <Box
            x={334}
            y={14}
            w={104}
            title="Train server"
            note="MCP server"
            on={Boolean(now && now.d < 0)}
            color={INK.c}
          />
          <path d="M64,58V242M386,58V242" stroke={INK.strong} strokeDasharray="4 5" />
          {MCP_STEPS.slice(0, s).map((m, i) => {
            const y = 82 + i * 28;
            const on = i === s - 1;
            const color = m.d > 0 ? INK.b : INK.c;
            return (
              <g key={i} opacity={on ? 1 : 0.55} className="lab-move">
                <path
                  d={m.d > 0 ? `M66,${y}H380` : `M384,${y}H70`}
                  stroke={color}
                  strokeWidth={on ? 2.75 : 1.5}
                />
                <path
                  d={m.d > 0 ? `M375,${y - 4.5}l8,4.5l-8,4.5z` : `M75,${y - 4.5}l-8,4.5l8,4.5z`}
                  fill={color}
                />
                <text
                  x={225}
                  y={y - 6}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontFamily={mono}
                  fontWeight={on ? 700 : 400}
                  fill={INK.ink}
                >
                  {m.a}
                </text>
              </g>
            );
          })}
        </Canvas>
      }
      player={player}
      say={
        now ? (
          now.say
        ) : (
          <>
            Without a standard, every app needs special code for every tool. MCP gives both sides
            one way to talk. Press Play.
          </>
        )
      }
      readouts={
        <>
          <Readout label="5 apps, 8 tools, no standard" value="40 connectors" tone="a" />
          <Readout label="With MCP" value="13 pieces" tone="c" />
        </>
      }
    />
  );
}

/** One agent doing everything, or a small team: what the hand-offs cost. */
export function MultiAgentLab() {
  const [team, setTeam] = useState<"one" | "team">("team");
  const [size, setSize] = useState(6);
  const player = usePlayer(5, 1500);
  const s = player.step;
  // Steps per listing: one agent's prompt grows with the job, a team pays for each hand-off.
  const calls = team === "one" ? size : size + 3;
  const slip =
    team === "one" ? clamp(0.03 * size * size * 0.45, 0, 0.95) : clamp(0.04 * size, 0, 0.95);
  const minutes = team === "one" ? size * 1.2 : Math.ceil(size / 3) * 1.2 + 1.4;
  const roles = [
    { x: 24, y: 104, t: "Researcher", n: "finds facts" },
    { x: 172, y: 104, t: "Writer", n: "writes it" },
    { x: 320, y: 104, t: "Checker", n: "finds mistakes" },
  ];
  return (
    <Machine
      stage={
        <Canvas
          w={440}
          h={230}
          label={team === "one" ? "One agent doing all the jobs" : "A manager with three helpers"}
        >
          {team === "team" ? (
            <>
              <Wire d="M196,54L72,104" on={s === 1} />
              <Wire d="M72,148C100,176 170,176 206,150" on={s === 2} />
              <Wire d="M236,150C270,176 340,176 366,150" on={s === 3} />
              <Wire d="M366,104L250,54" on={s === 4} back />
              <Box
                x={162}
                y={12}
                w={116}
                title="Manager"
                note="splits and joins"
                on={s === 0 || s === 4}
                color={INK.b}
              />
              {roles.map((r, i) => (
                <Box
                  key={r.t}
                  x={r.x}
                  y={r.y}
                  title={r.t}
                  note={r.n}
                  on={s === i + 1}
                  color={[INK.a, INK.d, INK.c][i] ?? INK.a}
                />
              ))}
            </>
          ) : (
            <>
              <Box
                x={152}
                y={36}
                w={136}
                h={58}
                title="One agent"
                note="finds, writes, checks"
                on
                color={INK.b}
              />
              {Array.from({ length: size }, (_, i) => (
                <rect
                  key={i}
                  x={220 - (size * 26) / 2 + i * 26}
                  y={124}
                  width={20}
                  height={26}
                  rx={4}
                  fill={i <= s ? INK.a : INK.strong}
                  fillOpacity={i <= s ? 0.6 : 0.35}
                  className="lab-move"
                />
              ))}
              <text x={220} y={172} textAnchor="middle" fontSize="10.5" fill={INK.muted}>
                {size} listings, one after another, all in one long chat
              </text>
            </>
          )}
          <text x={220} y={214} textAnchor="middle" fontSize="11" fill={INK.ink}>
            Chance of a mixed-up fact: {Math.round(slip * 100)}%
          </text>
        </Canvas>
      }
      player={player}
      say={
        team === "one" ? (
          <>
            {size <= 3
              ? "For a small job one agent is simpler, cheaper and easier to fix. Start here."
              : "The chat gets long, and facts from one listing leak into the next. This is when a team begins to pay off."}
          </>
        ) : (
          [
            <>The manager splits the job. Each helper gets only what it needs.</>,
            <>The researcher works in its own short chat, so nothing distracts it.</>,
            <>
              The writer never sees the raw research, only clean facts. Every hand-off can also lose
              something.
            </>,
            <>The checker didn't write the text, so it's better at spotting mistakes.</>,
            <>
              The manager joins the results.{" "}
              {size <= 3
                ? "For a job this small, all that passing around wasn't worth it."
                : "For a job this size, the extra calls bought fewer mistakes and a faster finish."}
            </>,
          ][s]
        )
      }
      controls={
        <>
          <Choice
            label="Who does the work"
            value={team}
            options={[
              { id: "one", label: "One agent" },
              { id: "team", label: "A team" },
            ]}
            onChange={(v) => {
              setTeam(v);
              player.go(0);
            }}
          />
          <Slider
            label="Product listings to write"
            value={size}
            min={1}
            max={12}
            step={1}
            digits={0}
            onChange={setSize}
          />
          <p className="text-[0.78rem] text-muted">
            Numbers here come from a simple model of the job, to show the shape of the trade-off.
          </p>
        </>
      }
      readouts={
        <>
          <Readout label="Model calls" value={String(calls)} tone="a" />
          <Readout label="Time" value={`${fmt(minutes, 1)} min`} tone="b" />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------- Learning from rewards */

const STALLS = [0.35, 0.62, 0.5];
/** Three chai stalls of unknown quality: keep exploring, or stick with the best so far? */
export function BanditLab() {
  const [eps, setEps] = useState(0.15);
  const days = 200;
  const run = useMemo(() => {
    const rng = seeded(17);
    const n = [0, 0, 0];
    const won = [0, 0, 0];
    const out = [{ n: [...n], won: [...won], pick: -1, explored: false, total: 0 }];
    let total = 0;
    for (let d = 0; d < days; d++) {
      const explore = rng.next() < eps;
      const guess = n.map((c, i) => (c ? at(won, i) / c : 1));
      const pick = explore ? Math.floor(rng.next() * 3) : guess.indexOf(Math.max(...guess));
      const good = rng.next() < at(STALLS, pick);
      n[pick] = at(n, pick) + 1;
      if (good) {
        won[pick] = at(won, pick) + 1;
        total++;
      }
      out.push({ n: [...n], won: [...won], pick, explored: explore, total });
    }
    return out;
  }, [eps]);
  const player = usePlayer(days + 1, 70);
  const now = run[player.step] ?? run[0];
  if (!now) return null;
  const best = 0.62 * player.step;
  return (
    <Machine
      stepName="day"
      stage={
        <Canvas w={440} h={230} label={`Day ${player.step}: ${now.total} good cups`}>
          {["Stall A", "Stall B", "Stall C"].map((name, i) => {
            const tries = at(now.n, i);
            const rate = tries ? at(now.won, i) / tries : 0;
            const x = 24 + i * 140;
            return (
              <g key={name}>
                <rect
                  x={x}
                  y={24}
                  width={116}
                  height={132}
                  rx={14}
                  fill={INK.canvas}
                  stroke={now.pick === i ? INK.a : INK.strong}
                  strokeWidth={now.pick === i ? 3 : 1.25}
                />
                <rect
                  x={x + 14}
                  y={140 - 90 * rate}
                  width={88}
                  height={90 * rate}
                  rx={5}
                  fill={i === 1 ? INK.c : INK.b}
                  fillOpacity={0.75}
                  className="lab-bar"
                />
                <line
                  x1={x + 8}
                  x2={x + 108}
                  y1={140 - 90 * at(STALLS, i)}
                  y2={140 - 90 * at(STALLS, i)}
                  stroke={INK.ink}
                  strokeDasharray="4 3"
                />
                <text
                  x={x + 58}
                  y={42}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="600"
                  fill={INK.ink}
                >
                  {name}
                </text>
                <text
                  x={x + 58}
                  y={176}
                  textAnchor="middle"
                  fontSize="11"
                  fill={INK.ink}
                  fontFamily={mono}
                >
                  {tries ? `${Math.round(rate * 100)}% good` : "not tried"}
                </text>
                <text x={x + 58} y={194} textAnchor="middle" fontSize="10.5" fill={INK.muted}>
                  {tries} visits
                </text>
              </g>
            );
          })}
          <text x={220} y={220} textAnchor="middle" fontSize="10.5" fill={INK.muted}>
            Dashed line: the true quality, which the player can't see
          </text>
        </Canvas>
      }
      player={player}
      say={
        player.step === 0 ? (
          <>
            Every morning you pick one stall. You don't know which is best, and you only learn about
            the one you visit.
          </>
        ) : eps === 0 ? (
          <>You never explore. If the best stall had one bad day early on, you may never go back.</>
        ) : (
          <>
            Day {player.step}:{" "}
            {now.explored ? "you explored, on a whim." : "you went with the best stall so far."}{" "}
            {eps > 0.6
              ? "Exploring this much wastes most mornings on stalls you already know are worse."
              : ""}
          </>
        )
      }
      controls={
        <Slider
          label="How often to explore"
          value={eps}
          min={0}
          max={1}
          step={0.05}
          onChange={setEps}
        />
      }
      readouts={
        <>
          <Readout label="Good cups" value={String(now.total)} tone="c" />
          <Readout
            label="Missed vs the best"
            value={fmt(Math.max(0, best - now.total), 0)}
            tone="a"
          />
        </>
      }
    />
  );
}

const MAZE = ["S..#.", ".#..G", "...#X", ".#...", "....."];
const MOVES = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
] as const;
const openCell = (r: number, c: number) =>
  r >= 0 && r < 5 && c >= 0 && c < 5 && MAZE[r]?.[c] !== "#";
/** A robot that learns a maze by bumping about in it. */
export function QLearningLab() {
  const [gamma, setGamma] = useState(0.9);
  const [eps, setEps] = useState(0.3);
  const trips = 60;
  const run = useMemo(() => {
    const rng = seeded(23);
    const q = Array.from({ length: 25 }, () => [0, 0, 0, 0]);
    const out: { q: number[][]; path: [number, number][]; reward: number }[] = [
      { q: q.map((r) => [...r]), path: [[0, 0]], reward: 0 },
    ];
    for (let t = 0; t < trips; t++) {
      let [r, c] = [0, 0];
      const path: [number, number][] = [[0, 0]];
      let reward = 0;
      for (let k = 0; k < 60; k++) {
        const row = q[r * 5 + c] ?? [];
        const best = row.indexOf(Math.max(...row));
        const a = rng.next() < eps || Math.max(...row) === 0 ? Math.floor(rng.next() * 4) : best;
        const [dr, dc] = MOVES[a] ?? [0, 0];
        const ok = openCell(r + dr, c + dc);
        const [nr, nc] = ok ? [r + dr, c + dc] : [r, c];
        const cell = MAZE[nr]?.[nc];
        const gain = cell === "G" ? 1 : cell === "X" ? -1 : -0.02;
        const end = cell === "G" || cell === "X";
        const next = end ? 0 : Math.max(...(q[nr * 5 + nc] ?? [0]));
        row[a] = at(row, a) + 0.5 * (gain + gamma * next - at(row, a));
        reward += gain;
        r = nr;
        c = nc;
        path.push([r, c]);
        if (end) break;
      }
      out.push({ q: q.map((x) => [...x]), path, reward });
    }
    return out;
  }, [gamma, eps]);
  const player = usePlayer(trips + 1, 260);
  const now = run[player.step] ?? run[0];
  if (!now) return null;
  const size = 44;
  const end = now.path[now.path.length - 1] ?? [0, 0];
  const found = MAZE[end[0]]?.[end[1]] === "G";
  return (
    <Machine
      stepName="trip"
      stage={
        <Canvas
          w={440}
          h={244}
          label={`Trip ${player.step}: ${now.path.length - 1} moves, ${found ? "reached the goal" : "did not reach the goal"}`}
        >
          <g transform="translate(14,12)">
            {MAZE.flatMap((line, r) =>
              [...line].map((ch, c) => {
                const row = now.q[r * 5 + c] ?? [0];
                const v = Math.max(...row);
                const a = row.indexOf(v);
                const [dr, dc] = MOVES[a] ?? [0, 0];
                const x = c * size;
                const y = r * size;
                return (
                  <g key={`${r}${c}`}>
                    <rect
                      x={x}
                      y={y}
                      width={size - 3}
                      height={size - 3}
                      rx={7}
                      fill={
                        ch === "#" ? INK.muted : ch === "G" ? INK.c : ch === "X" ? INK.a : INK.b
                      }
                      fillOpacity={
                        ch === "#" ? 0.75 : ch === "G" || ch === "X" ? 0.4 : clamp(v, 0, 1) * 0.5
                      }
                      stroke={INK.strong}
                      className="lab-move"
                    />
                    {ch === "G" && (
                      <text
                        x={x + 20}
                        y={y + 26}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill={INK.ink}
                      >
                        Goal
                      </text>
                    )}
                    {ch === "X" && (
                      <text
                        x={x + 20}
                        y={y + 26}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill={INK.ink}
                      >
                        Pit
                      </text>
                    )}
                    {(ch === "." || ch === "S") && v > 0.001 && (
                      <path
                        d={`M${x + 20 - dc * 9},${y + 20 - dr * 9}L${x + 20 + dc * 9},${y + 20 + dr * 9}m${-dc * 5 + dr * 4},${-dr * 5 + dc * 4}L${x + 20 + dc * 9},${y + 20 + dr * 9}l${-dc * 5 - dr * 4},${-dr * 5 - dc * 4}`}
                        fill="none"
                        stroke={INK.ink}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </g>
                );
              }),
            )}
            <polyline
              points={now.path.map(([r, c]) => `${c * size + 20},${r * size + 20}`).join(" ")}
              fill="none"
              stroke={INK.a}
              strokeWidth={2.25}
              strokeOpacity={0.55}
              strokeLinejoin="round"
            />
            <circle
              cx={end[1] * size + 20}
              cy={end[0] * size + 20}
              r={8}
              fill={INK.a}
              stroke={INK.canvas}
              strokeWidth={2}
              className="lab-move"
            />
          </g>
          <g transform="translate(256,20)">
            <text fontSize="10.5" fill={INK.muted}>
              moves per trip
            </text>
            {run.slice(1, player.step + 1).map((r, i) => (
              <rect
                key={i}
                x={i * 2.85}
                y={150 - Math.min(60, r.path.length) * 2.2}
                width={2.2}
                height={Math.min(60, r.path.length) * 2.2}
                fill={
                  MAZE[r.path[r.path.length - 1]?.[0] ?? 0]?.[
                    r.path[r.path.length - 1]?.[1] ?? 0
                  ] === "G"
                    ? INK.c
                    : INK.a
                }
              />
            ))}
            <text y={172} fontSize="10" fill={INK.muted}>
              green: reached the goal
            </text>
          </g>
        </Canvas>
      }
      player={player}
      say={
        player.step === 0 ? (
          <>
            The robot knows nothing. Every square looks the same, so it will wander. Goal: +1. Pit:
            −1. Each move costs a little.
          </>
        ) : player.step < 8 ? (
          <>
            When it stumbles on the goal, the square beside it becomes valuable. Next time, that
            value leaks one square further back.
          </>
        ) : (
          <>
            Trip {player.step}: arrows show the best move it knows from each square. The value has
            spread back from the goal towards the start.
          </>
        )
      }
      controls={
        <>
          <Slider
            label="How much it cares about later (γ)"
            value={gamma}
            min={0.1}
            max={0.99}
            step={0.01}
            onChange={setGamma}
          />
          <Slider
            label="How often it tries something random"
            value={eps}
            min={0}
            max={1}
            step={0.05}
            onChange={setEps}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Moves this trip" value={String(now.path.length - 1)} tone="b" />
          <Readout label="Reward" value={fmt(now.reward)} tone={now.reward > 0 ? "c" : "a"} />
        </>
      }
      code={{
        lines: [
          "best_next = max(Q[next_square])",
          "target = reward + gamma * best_next",
          "Q[square][move] += 0.5 * (target - Q[square][move])",
        ],
        active: player.step === 0 ? -1 : 2,
      }}
    />
  );
}

/** Turning up the chance of moves that worked, without knowing why they worked. */
export function PolicyGradientLab() {
  const [rate, setRate] = useState(0.25);
  const [base, setBase] = useState<"no" | "yes">("yes");
  const throws = 150;
  const run = useMemo(() => {
    const rng = seeded(41);
    let mu = 1.2;
    let avg = 0;
    const out: { mu: number; a: number; r: number }[] = [{ mu, a: mu, r: 0 }];
    for (let i = 0; i < throws; i++) {
      const a = mu + rng.normal() * 0.7;
      const r = Math.exp(-((a - 6.5) ** 2) / 9) * 2;
      const signal = base === "yes" ? r - avg : r;
      avg = avg * 0.9 + r * 0.1;
      mu = clamp(mu + rate * signal * ((a - mu) / 0.49), 0, 10);
      out.push({ mu, a, r });
    }
    return out;
  }, [rate, base]);
  const player = usePlayer(throws + 1, 90);
  const now = run[player.step] ?? run[0];
  if (!now) return null;
  const p = plot([0, 10], [0, 1], { w: 440, h: 170, pad: 20 });
  return (
    <Machine
      stepName="throw"
      stage={
        <Canvas
          w={440}
          h={236}
          label={`Throw ${player.step}: aiming at ${fmt(now.mu, 1)}, the hoop is at 6.5`}
        >
          <Axes p={p} grid={false} ticks={5} />
          <path
            d={p.path(
              Array.from(
                { length: 101 },
                (_, i) => [i / 10, Math.exp(-((i / 10 - now.mu) ** 2) / 0.98) * 0.9] as const,
              ),
            )}
            fill={INK.b}
            fillOpacity={0.18}
            stroke={INK.b}
            strokeWidth={2}
          />
          <rect
            x={p.sx(6.1)}
            y={22}
            width={p.sx(6.9) - p.sx(6.1)}
            height={128}
            rx={6}
            fill={INK.c}
            fillOpacity={0.25}
          />
          {run.slice(Math.max(1, player.step - 14), player.step + 1).map((t, i, list) => (
            <circle
              key={i}
              cx={clamp(p.sx(t.a), 8, 432)}
              cy={142}
              r={5}
              fill={t.r > 1 ? INK.c : INK.a}
              fillOpacity={0.25 + (0.75 * (i + 1)) / list.length}
            />
          ))}
          <g transform="translate(20,178)">
            <text fontSize="10" fill={INK.muted}>
              reward of each throw
            </text>
            {run.slice(1, player.step + 1).map((t, i) => (
              <rect
                key={i}
                x={i * 2.66}
                y={52 - t.r * 21}
                width={2}
                height={t.r * 21}
                fill={INK.c}
              />
            ))}
          </g>
        </Canvas>
      }
      player={player}
      say={
        player.step === 0 ? (
          <>
            The blue hump is where you tend to throw. The green band is the hoop, but nobody tells
            you where it is. You only hear a score.
          </>
        ) : (
          <>
            Throw {player.step} scored {fmt(now.r)}.{" "}
            {now.r > 1
              ? "Good: throws like that become more likely."
              : "Poor: throws like that become less likely."}{" "}
            No formula for the hoop was ever needed.
          </>
        )
      }
      controls={
        <>
          <Slider
            label="Learning rate"
            value={rate}
            min={0.02}
            max={0.8}
            step={0.02}
            onChange={setRate}
          />
          <Choice
            label="Compare with the usual score"
            value={base}
            options={[
              { id: "yes", label: "With a baseline" },
              { id: "no", label: "Raw reward" },
            ]}
            onChange={setBase}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Aiming at" value={fmt(now.mu)} tone="b" />
          <Readout label="Hoop" value="6.50" tone="c" />
        </>
      }
    />
  );
}

/* ----------------------------------------------------- Recommenders and forecasting */

const RATINGS = [
  [5, 4, 0, 1, 0],
  [4, 0, 1, 0, 1],
  [0, 1, 5, 4, 0],
  [1, 0, 4, 5, 2],
  [5, 5, 0, 0, 1],
];
const TITLES = ["Sholay Nights", "Chai & Laughs", "Star Voyage", "Robot Dawn", "Quiet River"];
/** Filling the gaps in a table of ratings by finding hidden tastes. */
export function MatrixFactorizationLab() {
  const [k, setK] = useState(2);
  const rounds = 80;
  const run = useMemo(() => {
    const rng = seeded(3);
    const U = Array.from({ length: 5 }, () =>
      Array.from({ length: k }, () => 0.9 + rng.next() * 0.5),
    );
    const V = Array.from({ length: 5 }, () =>
      Array.from({ length: k }, () => 0.9 + rng.next() * 0.5),
    );
    const dot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * at(v, i), 0);
    const snap = () => U.map((u) => V.map((v) => dot(u, v)));
    const out = [snap()];
    for (let n = 0; n < rounds; n++) {
      for (let pass = 0; pass < 4; pass++)
        RATINGS.forEach((row, i) =>
          row.forEach((r, j) => {
            if (!r) return;
            const u = U[i] ?? [];
            const v = V[j] ?? [];
            const e = r - dot(u, v);
            for (let f = 0; f < k; f++) {
              const uf = at(u, f);
              u[f] = uf + 0.03 * (e * at(v, f) - 0.02 * uf);
              v[f] = at(v, f) + 0.03 * (e * uf - 0.02 * at(v, f));
            }
          }),
        );
      out.push(snap());
    }
    return out;
  }, [k]);
  const player = usePlayer(rounds + 1, 110);
  const now = run[player.step] ?? [];
  let miss = 0;
  let n = 0;
  RATINGS.forEach((row, i) =>
    row.forEach((r, j) => {
      if (r) {
        miss += (r - at(now[i] ?? [], j)) ** 2;
        n++;
      }
    }),
  );
  return (
    <Machine
      stepName="round"
      stage={
        <Canvas
          w={440}
          h={238}
          label={`Round ${player.step}: average miss ${fmt(Math.sqrt(miss / n))} stars`}
        >
          {TITLES.map((t, j) => (
            <text key={t} x={122 + j * 64} y={22} textAnchor="middle" fontSize="9.5" fill={INK.ink}>
              {t}
            </text>
          ))}
          {["Asha", "Ravi", "Meena", "Imran", "Dev"].map((name, i) => (
            <g key={name}>
              <text x={76} y={54 + i * 39} textAnchor="end" fontSize="12" fill={INK.ink}>
                {name}
              </text>
              {TITLES.map((_, j) => {
                const real = at(RATINGS[i] ?? [], j);
                const guess = clamp(at(now[i] ?? [], j), 0, 5);
                return (
                  <g key={j}>
                    <rect
                      x={92 + j * 64}
                      y={33 + i * 39}
                      width={60}
                      height={34}
                      rx={7}
                      fill={real ? INK.b : INK.a}
                      fillOpacity={(guess / 5) * 0.45}
                      stroke={real ? INK.strong : INK.a}
                      strokeDasharray={real ? "" : "4 3"}
                      strokeWidth={1.25}
                      className="lab-move"
                    />
                    <text
                      x={122 + j * 64}
                      y={48 + i * 39}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="600"
                      fontFamily={mono}
                      fill={INK.ink}
                    >
                      {fmt(guess, 1)}
                    </text>
                    <text
                      x={122 + j * 64}
                      y={61 + i * 39}
                      textAnchor="middle"
                      fontSize="9"
                      fill={INK.muted}
                    >
                      {real ? `gave ${real}` : "guess"}
                    </text>
                  </g>
                );
              })}
            </g>
          ))}
        </Canvas>
      }
      player={player}
      say={
        player.step === 0 ? (
          <>
            Solid boxes were rated. Dashed boxes are gaps: films that person hasn't seen. We want to
            guess those.
          </>
        ) : k === 1 ? (
          <>
            One hidden taste can only say “likes films more or less”. It can't tell a drama fan from
            a science fiction fan.
          </>
        ) : (
          <>
            Each person and each film gets {k} hidden numbers, tuned until the solid boxes match.
            The gaps then fill themselves in.
          </>
        )
      }
      controls={
        <Slider
          label="Hidden tastes"
          value={k}
          min={1}
          max={4}
          step={1}
          digits={0}
          onChange={(v) => {
            setK(v);
            player.go(0);
          }}
        />
      }
      readouts={
        <>
          <Readout label="Average miss (stars)" value={fmt(Math.sqrt(miss / n))} tone="a" />
          <Readout
            label="Asha on Star Voyage"
            value={fmt(clamp(at(now[0] ?? [], 2), 0, 5), 1)}
            tone="b"
          />
        </>
      }
    />
  );
}

const SALES = (() => {
  const rng = seeded(88);
  return Array.from(
    { length: 48 },
    (_, i) => 40 + i * 0.55 + 13 * Math.sin((i / 12) * 2 * Math.PI) + rng.normal() * 2.6,
  );
})();
/** Testing a forecast honestly: always train on the past, always test on what came next. */
export function BacktestLab() {
  const [model, setModel] = useState<"last" | "season" | "both">("season");
  const folds = 6;
  const player = usePlayer(folds + 1, 1200);
  const s = player.step;
  const start = 18;
  const guess = (cut: number, i: number) => {
    if (model === "last") return at(SALES, cut - 1);
    const same = at(SALES, i - 12);
    if (model === "season") return same;
    const recent = SALES.slice(cut - 6, cut).reduce((a, b) => a + b, 0) / 6;
    const year = SALES.slice(cut - 18, cut - 12).reduce((a, b) => a + b, 0) / 6;
    return same + (recent - year);
  };
  const foldError = (f: number) => {
    const cut = start + f * 5;
    return (
      Array.from({ length: 5 }, (_, k) =>
        Math.abs(at(SALES, cut + k) - guess(cut, cut + k)),
      ).reduce((a, b) => a + b, 0) / 5
    );
  };
  const done = Array.from({ length: s }, (_, f) => foldError(f));
  const mean = done.length ? done.reduce((a, b) => a + b, 0) / done.length : 0;
  const cut = start + Math.max(0, s - 1) * 5;
  const p = plot([0, 47], [20, 90], { w: 440, h: 200, pad: 24 });
  return (
    <Machine
      stepName="test"
      stage={
        <Canvas
          w={440}
          h={214}
          label={
            s ? `Test ${s}: average miss ${fmt(at(done, s - 1), 1)}` : "Four years of monthly sales"
          }
        >
          <Axes p={p} grid={false} />
          {s > 0 && (
            <rect
              x={p.sx(0)}
              y={24}
              width={p.sx(cut - 1) - p.sx(0)}
              height={152}
              fill={INK.b}
              fillOpacity={0.1}
              className="lab-bar"
            />
          )}
          {s > 0 && (
            <rect
              x={p.sx(cut - 0.5)}
              y={24}
              width={p.sx(cut + 4.5) - p.sx(cut - 0.5)}
              height={152}
              fill={INK.a}
              fillOpacity={0.14}
              className="lab-move"
            />
          )}
          <path
            d={p.path(SALES.map((v, i) => [i, v] as const))}
            fill="none"
            stroke={INK.ink}
            strokeWidth={1.75}
          />
          {s > 0 &&
            Array.from({ length: 5 }, (_, k) => (
              <circle
                key={k}
                cx={p.sx(cut + k)}
                cy={p.sy(guess(cut, cut + k))}
                r={4.5}
                fill={INK.a}
                stroke={INK.canvas}
                strokeWidth={1.5}
                className="lab-move"
              />
            ))}
          <text x={220} y={208} textAnchor="middle" fontSize="10" fill={INK.muted}>
            month (blue: used to learn, orange: predicted, then checked)
          </text>
        </Canvas>
      }
      player={player}
      say={
        s === 0 ? (
          <>
            Shuffling months into a test set would let the model peek at the future. Instead we walk
            forward through time.
          </>
        ) : (
          <>
            Test {s}: stand at month {cut}, look only backwards, predict the next 5, then check.
            Average miss: {fmt(at(done, s - 1), 1)}.
          </>
        )
      }
      controls={
        <Choice
          label="Forecast"
          value={model}
          options={[
            { id: "last", label: "Same as last month" },
            { id: "season", label: "Same as last year" },
            { id: "both", label: "Last year plus growth" },
          ]}
          onChange={setModel}
        />
      }
      readouts={
        <>
          <Readout
            label="Average miss, all tests"
            value={done.length ? fmt(mean, 1) : "—"}
            tone="a"
          />
          <Readout label="Tests run" value={`${s} of ${folds}`} tone="b" />
        </>
      }
    />
  );
}
