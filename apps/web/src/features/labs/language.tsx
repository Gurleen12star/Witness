import { useMemo, useState } from "react";
import { Canvas, Choice, Readout, Slider } from "./kit";
import { INK, at, clamp, fmt, seeded } from "./math";
import { learnMerges } from "./bpe";
import { Machine } from "./player";
import { usePlayer } from "./use-player";

const mono = "var(--font-mono, monospace)";
const PALETTE = [INK.a, INK.b, INK.c, INK.d] as const;
const hue = (text: string) =>
  PALETTE[[...text].reduce((s, c) => s + c.charCodeAt(0), 0) % 4] ?? INK.a;

/* --------------------------------------------------------------- Byte-pair encoding */

const SAMPLES = {
  english: "the cat sat on the mat and the cat ate the rat that sat",
  hindi: "नमस्ते दोस्त नमस्ते भारत दोस्त दोस्त नमस्ते",
  code: "for i in range for j in range print range",
} as const;

/** Letters joining into tokens, on the student's own sentence. */
export function TokenizerLab() {
  const [text, setText] = useState<string>(SAMPLES.english);
  const frames = useMemo(() => learnMerges(text || "a", 24), [text]);
  const player = usePlayer(frames.length, 950);
  const frame = frames[player.step] ?? { words: [], merge: null };
  const tokens = frame.words.flat().length;
  const letters = frames[0]?.words.flat().length ?? 1;
  const vocab = new Set(frame.words.flat()).size;
  const next = frames[player.step + 1]?.merge;
  const nice = (t: string) => t.replace(/·/g, "␣");
  return (
    <Machine
      stepName="merge"
      stage={
        <div
          role="img"
          aria-label={`${tokens} tokens after ${player.step} merges`}
          className="flex min-h-52 min-w-0 flex-wrap content-start items-start gap-x-3 gap-y-2.5 p-3"
        >
          {frame.words.map((word, w) => (
            <span key={w} className="inline-flex max-w-full flex-wrap gap-0.5">
              {word.map((token, i) => {
                const fresh = frame.merge && token === frame.merge.pair.join("");
                return (
                  <span
                    key={`${i}-${token}`}
                    className="lab-move inline-flex h-8 items-center rounded-md border px-1.5 font-mono text-[0.9rem] whitespace-pre text-ink"
                    style={{
                      borderColor: fresh
                        ? INK.a
                        : `color-mix(in srgb, ${hue(token)} 45%, transparent)`,
                      background: `color-mix(in srgb, ${hue(token)} ${fresh ? 30 : 12}%, transparent)`,
                      boxShadow: fresh ? `0 0 0 2px ${INK.a}` : "none",
                    }}
                  >
                    {nice(token)}
                  </span>
                );
              })}
            </span>
          ))}
        </div>
      }
      player={player}
      say={
        frame.merge ? (
          <>
            “{nice(frame.merge.pair[0])}” and “{nice(frame.merge.pair[1])}” sat side by side{" "}
            {frame.merge.count} times, more than any other pair. They become one token.
          </>
        ) : (
          <>
            Every letter is its own token, and ␣ marks the end of a word. The commonest neighbours
            will join first. Can you guess which?
          </>
        )
      }
      controls={
        <>
          <Choice
            label="Text"
            value={
              (Object.keys(SAMPLES) as (keyof typeof SAMPLES)[]).find((k) => SAMPLES[k] === text) ??
              "own"
            }
            options={[
              { id: "english", label: "English" },
              { id: "hindi", label: "Hindi" },
              { id: "code", label: "Code" },
            ]}
            onChange={(v) => {
              if (v !== "own") setText(SAMPLES[v]);
              player.go(0);
            }}
          />
          <label className="grid gap-1 text-[0.8125rem] text-muted">
            Or type your own
            <textarea
              value={text}
              maxLength={160}
              rows={2}
              onChange={(e) => {
                setText(e.currentTarget.value);
                player.go(0);
              }}
              className="w-full min-w-0 resize-y rounded-lg border border-line-strong bg-canvas px-2.5 py-2 text-[0.9rem] text-ink"
            />
          </label>
          {next && player.step > 0 && (
            <p className="text-[0.78rem] text-muted">
              Predict the next merge before you press forward.
            </p>
          )}
        </>
      }
      readouts={
        <>
          <Readout label="Tokens" value={`${tokens} (was ${letters})`} tone="a" />
          <Readout label="Different tokens" value={String(vocab)} tone="b" />
        </>
      }
      code={{
        lines: [
          "pairs = count_neighbours(words)",
          "best = max(pairs, key=pairs.get)",
          "words = merge(words, best)",
          "merges.append(best)",
        ],
        active: player.step === 0 ? 0 : 2,
      }}
    />
  );
}

/* ------------------------------------------------------------------------- Embeddings */

const WORDS: { w: string; x: number; y: number; g: 0 | 1 | 2 | 3 }[] = [
  { w: "chai", x: 78, y: 62, g: 0 },
  { w: "coffee", x: 108, y: 44, g: 0 },
  { w: "milk", x: 122, y: 78, g: 0 },
  { w: "samosa", x: 66, y: 96, g: 0 },
  { w: "cricket", x: 330, y: 52, g: 1 },
  { w: "hockey", x: 362, y: 72, g: 1 },
  { w: "football", x: 342, y: 98, g: 1 },
  { w: "king", x: 96, y: 206, g: 2 },
  { w: "queen", x: 164, y: 206, g: 2 },
  { w: "man", x: 96, y: 160, g: 2 },
  { w: "woman", x: 164, y: 160, g: 2 },
  { w: "python", x: 332, y: 186, g: 3 },
  { w: "java", x: 368, y: 168, g: 3 },
  { w: "loop", x: 304, y: 212, g: 3 },
  { w: "bug", x: 372, y: 214, g: 3 },
];
/** Words as places on a map: near means similar, and directions carry meaning. */
export function EmbeddingsLab() {
  const [mode, setMode] = useState<"near" | "sum">("near");
  const [pick, setPick] = useState(0);
  const player = usePlayer(4, 1400);
  const s = player.step;
  const word = WORDS[pick] ?? { w: "", x: 0, y: 0, g: 0 };
  const near = WORDS.map((o) => ({ ...o, d: Math.hypot(o.x - word.x, o.y - word.y) }))
    .filter((o) => o.w !== word.w)
    .sort((a, b) => a.d - b.d)
    .slice(0, 3);
  const find = (w: string) => WORDS.find((o) => o.w === w) ?? { x: 0, y: 0 };
  const king = find("king");
  const man = find("man");
  const woman = find("woman");
  const at1 = { x: king.x - man.x + woman.x, y: king.y - man.y + woman.y };
  return (
    <Machine
      stage={
        <Canvas
          w={440}
          h={250}
          label={
            mode === "near"
              ? `Nearest to ${word.w}: ${near.map((n) => n.w).join(", ")}`
              : "King minus man plus woman lands on queen"
          }
          onPointer={(x, y) => {
            if (mode !== "near") return;
            const best = WORDS.reduce(
              (b, o, i) =>
                Math.hypot(o.x - x, o.y - y) <
                Math.hypot((WORDS[b]?.x ?? 0) - x, (WORDS[b]?.y ?? 0) - y)
                  ? i
                  : b,
              0,
            );
            setPick(best);
          }}
        >
          {mode === "near" &&
            s >= 1 &&
            near
              .slice(0, s)
              .map((n) => (
                <line
                  key={n.w}
                  x1={word.x}
                  y1={word.y}
                  x2={n.x}
                  y2={n.y}
                  stroke={INK.a}
                  strokeWidth={2}
                  strokeDasharray="4 3"
                />
              ))}
          {mode === "sum" && (
            <g strokeWidth={2.5} fill="none" strokeLinecap="round">
              {s >= 1 && (
                <path
                  d={`M${man.x},${man.y}L${king.x},${king.y}`}
                  stroke={INK.b}
                  className="lab-move"
                />
              )}
              {s >= 2 && (
                <path
                  d={`M${woman.x},${woman.y}L${at1.x},${at1.y}`}
                  stroke={INK.b}
                  className="lab-move"
                />
              )}
              {s >= 3 && <circle cx={at1.x} cy={at1.y} r={22} stroke={INK.a} />}
            </g>
          )}
          {WORDS.map((o, i) => {
            const on =
              mode === "near"
                ? i === pick || (s >= 1 && near.slice(0, s).some((n) => n.w === o.w))
                : ["king", "man", "woman", "queen"].includes(o.w);
            return (
              <g
                key={o.w}
                opacity={on || (mode === "near" && s === 0) ? 1 : 0.42}
                className="lab-move"
              >
                <circle
                  cx={o.x}
                  cy={o.y}
                  r={mode === "near" && i === pick ? 7 : 4.5}
                  fill={PALETTE[o.g]}
                  stroke={INK.canvas}
                  strokeWidth={1.5}
                />
                <text
                  x={o.x}
                  y={o.y - 10}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight={on ? 600 : 400}
                  fill={INK.ink}
                >
                  {o.w}
                </text>
              </g>
            );
          })}
        </Canvas>
      }
      player={player}
      say={
        mode === "near" ? (
          s === 0 ? (
            <>
              Each word is a point. Nobody placed them by hand: words used in the same kind of
              sentence drift together. Tap a word, then play.
            </>
          ) : (
            <>
              Closest to <b>{word.w}</b>:{" "}
              {near
                .slice(0, s)
                .map((n) => n.w)
                .join(", ")}
              . Search by meaning is just this: find the nearest points.
            </>
          )
        ) : (
          [
            <>Directions carry meaning too. Watch what happens between man and king.</>,
            <>The step from “man” to “king” is roughly “make it royal”.</>,
            <>Take the very same step, but start at “woman”.</>,
            <>
              You land on “queen”. In a real model you land near it, not exactly on it, and it
              doesn't work for every word.
            </>,
          ][s]
        )
      }
      controls={
        <Choice
          label="Show"
          value={mode}
          options={[
            { id: "near", label: "Nearest words" },
            { id: "sum", label: "King − man + woman" },
          ]}
          onChange={(v) => {
            setMode(v);
            player.go(0);
          }}
        />
      }
      readouts={
        <>
          <Readout label="Here" value="2 numbers each" tone="b" />
          <Readout label="Real models" value="300 to 4,000" tone="a" />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------- Attention */

const SENTENCE = ["The", "bank", "by", "the", "river", "was", "muddy"];
/** Hand-set scores that show the pattern trained heads learn; softmax is applied for real. */
const SCORES = [
  [2, 2.2, 0, 0.4, 0.4, 0.2, 0.2],
  [0.4, 1.6, 0.6, 0.2, 3.4, 0.3, 2.3],
  [0.2, 1.8, 1.4, 0.4, 2.2, 0.2, 0.2],
  [0.1, 0.4, 0.5, 1.6, 2.9, 0.1, 0.2],
  [0.1, 2.1, 1.1, 1, 2.2, 0.2, 1.2],
  [0.3, 2.9, 0.1, 0.1, 0.7, 1.4, 1.8],
  [0.1, 2.6, 0.1, 0.1, 2.1, 1.1, 1.9],
];
const softmaxOf = (row: readonly number[]) => {
  const top = Math.max(...row);
  const e = row.map((v) => (v === -Infinity ? 0 : Math.exp(v - top)));
  const total = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / total);
};
/** The whole attention table: every word asking every other word. */
export function AttentionMatrixLab() {
  const [masked, setMasked] = useState<"no" | "yes">("no");
  const player = usePlayer(8, 1150);
  const row = player.step - 1;
  const n = SENTENCE.length;
  const table = SCORES.map((r, i) =>
    softmaxOf(r.map((v, j) => (masked === "yes" && j > i ? -Infinity : v))),
  );
  const cell = 29;
  const now = table[Math.max(0, row)] ?? [];
  const top = now.indexOf(Math.max(...now));
  return (
    <Machine
      stepName="word"
      stage={
        <Canvas
          w={440}
          h={270}
          label={
            row < 0 ? "An empty attention table" : `${SENTENCE[row]} looks most at ${SENTENCE[top]}`
          }
        >
          {SENTENCE.map((w, j) => (
            <text
              key={j}
              transform={`translate(${98 + j * cell + 12},52) rotate(-42)`}
              fontSize="11.5"
              fill={INK.ink}
            >
              {w}
            </text>
          ))}
          {SENTENCE.map((w, i) => (
            <g key={i}>
              <text
                x={88}
                y={62 + i * cell + 18}
                textAnchor="end"
                fontSize="12"
                fontWeight={i === row ? 700 : 400}
                fill={i <= row ? INK.ink : INK.muted}
              >
                {w}
              </text>
              {SENTENCE.map((_, j) => {
                const v = at(table[i] ?? [], j);
                const hidden = masked === "yes" && j > i;
                return (
                  <g key={j}>
                    <rect
                      x={94 + j * cell}
                      y={62 + i * cell}
                      width={cell - 2.5}
                      height={cell - 2.5}
                      rx={4}
                      fill={hidden ? INK.line : INK.a}
                      fillOpacity={hidden ? 0.7 : i <= row ? 0.05 + v * 0.9 : 0.03}
                      stroke={i === row ? INK.a : INK.line}
                      className="lab-move"
                    />
                    {i <= row && !hidden && v > 0.1 && (
                      <text
                        x={94 + j * cell + 13}
                        y={62 + i * cell + 17.5}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontFamily={mono}
                        fill={INK.ink}
                      >
                        {Math.round(v * 100)}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          ))}
          <text x={320} y={92} fontSize="11" fill={INK.muted}>
            Rows ask.
          </text>
          <text x={320} y={108} fontSize="11" fill={INK.muted}>
            Columns answer.
          </text>
          <text x={320} y={124} fontSize="11" fill={INK.muted}>
            Each row adds to 100.
          </text>
          {n > 0 && masked === "yes" && (
            <text x={320} y={148} fontSize="11" fill={INK.muted}>
              Grey: not written yet.
            </text>
          )}
        </Canvas>
      }
      player={player}
      say={
        row < 0 ? (
          <>
            “Bank” could mean money or a riverside. To know, the word must look at its neighbours.
            Every word gets a turn to ask.
          </>
        ) : (
          <>
            <b>{SENTENCE[row]}</b> puts {Math.round(at(now, top) * 100)}% of its attention on{" "}
            <b>{SENTENCE[top]}</b>.
            {row === 1
              ? masked === "yes"
                ? " It can't see “river” yet, so its meaning is still open."
                : " So here, bank means a riverside."
              : ""}
          </>
        )
      }
      controls={
        <Choice
          label="May a word look ahead?"
          value={masked}
          options={[
            { id: "no", label: "Yes (like BERT)" },
            { id: "yes", label: "No (like GPT)" },
          ]}
          onChange={setMasked}
        />
      }
      readouts={
        <>
          <Readout label="Questions asked" value={`${Math.max(0, row + 1)} of ${n}`} tone="b" />
          <Readout label="Pairs in all" value={String(n * n)} tone="a" />
        </>
      }
      code={{
        lines: [
          "scores = Q @ K.T / sqrt(d)",
          "scores[future] = -inf      # GPT only",
          "weights = softmax(scores)",
          "out = weights @ V",
        ],
        active: row < 0 ? 0 : masked === "yes" && row < 2 ? 1 : 2,
      }}
    />
  );
}

const STAGES = [
  {
    name: "Token vectors",
    note: "one per word",
    say: "Each word arrives as a list of numbers. The block will improve that list without changing its size.",
  },
  {
    name: "Normalise",
    note: "keep numbers tame",
    say: "The numbers are scaled so no word shouts over the others. This keeps deep stacks stable.",
  },
  {
    name: "Self-attention",
    note: "words talk",
    say: "Every word gathers what it needs from the others. This is the only place where words exchange information.",
  },
  {
    name: "Add",
    note: "skip link",
    say: "What attention found is added to the original list. If it found nothing useful, the original still gets through.",
  },
  { name: "Normalise", note: "again", say: "Scaled once more, before the second half." },
  {
    name: "Feed-forward",
    note: "each word thinks",
    say: "Each word is processed alone by a small network, four times wider inside. Much of what a model knows is stored here.",
  },
  {
    name: "Add",
    note: "skip link",
    say: "Added back again. The result has the same shape as the input, so you can stack this block 12, 32 or 80 times.",
  },
];
/** One transformer block, with the data travelling up through it. */
export function TransformerBlockLab() {
  const [blocks, setBlocks] = useState(12);
  const [width, setWidth] = useState(768);
  const player = usePlayer(STAGES.length, 1500);
  const s = player.step;
  const y = (i: number) => 238 - i * 34;
  const params = blocks * (4 * width * width + 8 * width * width);
  return (
    <Machine
      stage={
        <Canvas w={440} h={264} label={`Step ${s + 1}: ${STAGES[s]?.name}`}>
          <path d={`M112,${y(0) - 6}V${y(6)}`} stroke={INK.strong} strokeWidth={2} />
          <path
            d={`M206,${y(0) - 14}H300V${y(3)}H212`}
            fill="none"
            stroke={s === 3 ? INK.c : INK.strong}
            strokeWidth={s === 3 ? 3 : 1.5}
            strokeDasharray="5 4"
            className="lab-move"
          />
          <path
            d={`M206,${y(3) - 14}H326V${y(6)}H212`}
            fill="none"
            stroke={s === 6 ? INK.c : INK.strong}
            strokeWidth={s === 6 ? 3 : 1.5}
            strokeDasharray="5 4"
            className="lab-move"
          />
          {STAGES.map((stage, i) => {
            const on = i === s;
            const big = i === 2 || i === 5;
            const color = i === 2 ? INK.a : i === 5 ? INK.b : INK.c;
            return (
              <g key={i} className="lab-move">
                <rect
                  x={22}
                  y={y(i) - 13}
                  width={184}
                  height={26}
                  rx={i === 3 || i === 6 ? 13 : 7}
                  fill={INK.canvas}
                />
                <rect
                  x={22}
                  y={y(i) - 13}
                  width={184}
                  height={26}
                  rx={i === 3 || i === 6 ? 13 : 7}
                  fill={color}
                  fillOpacity={on ? 0.28 : big ? 0.1 : 0.03}
                  stroke={on ? color : INK.strong}
                  strokeWidth={on ? 2.5 : 1}
                />
                <text
                  x={34}
                  y={y(i) + 4}
                  fontSize="12"
                  fontWeight={on || big ? 600 : 400}
                  fill={INK.ink}
                >
                  {stage.name}
                </text>
                <text x={196} y={y(i) + 4} textAnchor="end" fontSize="10" fill={INK.muted}>
                  {stage.note}
                </text>
              </g>
            );
          })}
          {Array.from({ length: 5 }, (_, i) => (
            <rect
              key={i}
              x={348 + i * 15}
              y={y(s) - 11}
              width={11}
              height={22}
              rx={3}
              fill={PALETTE[(i + s) % 4]}
              fillOpacity={0.35 + 0.13 * ((i * 3 + s * 2) % 5)}
              className="lab-move"
            />
          ))}
          <text
            x={384}
            y={y(s) + 28 > 258 ? y(s) - 18 : y(s) + 26}
            textAnchor="middle"
            fontSize="10"
            fill={INK.muted}
            className="lab-move"
          >
            5 words in, 5 out
          </text>
        </Canvas>
      }
      player={player}
      say={STAGES[s]?.say}
      controls={
        <>
          <Slider
            label="Blocks stacked"
            value={blocks}
            min={1}
            max={96}
            step={1}
            digits={0}
            onChange={setBlocks}
          />
          <Slider
            label="Numbers per word"
            value={width}
            min={128}
            max={4096}
            step={128}
            digits={0}
            onChange={setWidth}
          />
        </>
      }
      readouts={
        <>
          <Readout
            label="Weights in the stack"
            value={
              params >= 1e9 ? `${fmt(params / 1e9, 1)} billion` : `${fmt(params / 1e6, 0)} million`
            }
            tone="a"
          />
          <Readout label="Shape in and out" value={`5 × ${width}`} tone="b" />
        </>
      }
    />
  );
}

/* -------------------------------------------------------------------------- Sampling */

const NEXT = [
  { w: "chai", s: 3.1 },
  { w: "coffee", s: 2.6 },
  { w: "water", s: 1.9 },
  { w: "lassi", s: 1.4 },
  { w: "juice", s: 0.9 },
  { w: "milk", s: 0.5 },
  { w: "petrol", s: -1.6 },
  { w: "Tuesday", s: -2.4 },
];
/** How the next word is chosen: temperature, top-k and top-p, then a dice roll. */
export function SamplingLab() {
  const [temp, setTemp] = useState(1);
  const [topK, setTopK] = useState(8);
  const [topP, setTopP] = useState(1);
  const player = usePlayer(61, 90);
  const base = softmaxOf(NEXT.map((n) => n.s / temp));
  // A word stays while the words above it add up to less than top-p, and it's inside top-k.
  const kept = base.map((p, i) => {
    const above = base.slice(0, i).reduce((sum, q) => sum + q, 0);
    return i < topK && above < topP ? p : 0;
  });
  const total = kept.reduce((a, b) => a + b, 0);
  const final = kept.map((p) => p / total);
  const counts = Array<number>(NEXT.length).fill(0);
  const rng = seeded(404);
  const picks = Array.from({ length: player.step }, () => {
    const roll = rng.next();
    const edges = final.map((_, i) => final.slice(0, i + 1).reduce((a, b) => a + b, 0));
    return Math.max(
      0,
      edges.findIndex((edge) => roll < edge),
    );
  });
  for (const pick of picks) counts[pick] = at(counts, pick) + 1;
  const last = picks[picks.length - 1] ?? -1;
  return (
    <Machine
      stepName="pick"
      stage={
        <Canvas
          w={440}
          h={250}
          label={`Most likely next word: chai, ${Math.round(at(final, 0) * 100)}%`}
        >
          <text x={14} y={20} fontSize="13" fill={INK.ink}>
            “In the morning I drink a cup of{" "}
            <tspan fontWeight="700" fill={INK.a}>
              {last >= 0 ? NEXT[last]?.w : "____"}
            </tspan>
            ”
          </text>
          {NEXT.map((n, i) => {
            const y = 40 + i * 25;
            const cut = at(final, i) === 0;
            return (
              <g key={n.w}>
                <text
                  x={72}
                  y={y + 13}
                  textAnchor="end"
                  fontSize="12"
                  fill={cut ? INK.muted : INK.ink}
                  textDecoration={cut ? "line-through" : ""}
                >
                  {n.w}
                </text>
                <rect
                  x={80}
                  y={y}
                  width={230 * at(base, i)}
                  height={17}
                  rx={4}
                  fill={INK.strong}
                  fillOpacity={0.55}
                  className="lab-bar"
                />
                <rect
                  x={80}
                  y={y}
                  width={230 * at(final, i)}
                  height={17}
                  rx={4}
                  fill={i === last ? INK.a : INK.b}
                  fillOpacity={0.85}
                  className="lab-bar"
                />
                <text
                  x={322}
                  y={y + 13}
                  fontSize="11"
                  fontFamily={mono}
                  fill={cut ? INK.muted : INK.ink}
                >
                  {cut ? "cut" : `${(at(final, i) * 100).toFixed(at(final, i) < 0.01 ? 2 : 0)}%`}
                </text>
                <text
                  x={428}
                  y={y + 13}
                  textAnchor="end"
                  fontSize="11"
                  fontFamily={mono}
                  fill={INK.muted}
                >
                  {player.step ? `${at(counts, i)}×` : ""}
                </text>
              </g>
            );
          })}
        </Canvas>
      }
      player={player}
      say={
        player.step === 0 ? (
          <>
            The model never picks a word. It gives every word a chance, and then we roll a dice.
            Press Play to roll 60 times.
          </>
        ) : temp < 0.35 ? (
          <>
            Low temperature: the top word nearly always wins. Good for code and facts, dull for
            stories.
          </>
        ) : temp > 1.6 && topP > 0.95 && topK > 6 ? (
          <>
            High temperature flattens the chances, so silly words like “petrol” get picked now and
            then.
          </>
        ) : (
          <>{player.step} picks so far. The counts on the right settle towards the percentages.</>
        )
      }
      controls={
        <>
          <Slider
            label="Temperature"
            value={temp}
            min={0.1}
            max={2.5}
            step={0.05}
            onChange={setTemp}
          />
          <Slider
            label="Top-k: keep this many words"
            value={topK}
            min={1}
            max={8}
            step={1}
            digits={0}
            onChange={setTopK}
          />
          <Slider
            label="Top-p: keep words until they add to"
            value={topP}
            min={0.1}
            max={1}
            step={0.05}
            onChange={setTopP}
          />
        </>
      }
      readouts={
        <>
          <Readout
            label="Words still allowed"
            value={`${final.filter((p) => p > 0).length} of 8`}
            tone="b"
          />
          <Readout label="Last pick" value={last >= 0 ? (NEXT[last]?.w ?? "") : "none"} tone="a" />
        </>
      }
    />
  );
}

/* -------------------------------------------------------------------------- KV cache */

const WRITE = ["Once", "upon", "a", "time", "a", "small", "robot", "learned"];
/** Why writing one more word needn't reread everything. */
export function KvCacheLab() {
  const [cache, setCache] = useState<"on" | "off">("off");
  const player = usePlayer(WRITE.length, 900);
  const n = player.step + 1;
  const workOff = (n * (n + 1)) / 2;
  const workOn = n;
  const work = cache === "on" ? workOn : workOff;
  return (
    <Machine
      stepName="word"
      stage={
        <Canvas w={450} h={236} label={`Word ${n}: ${work} keys and values worked out so far`}>
          {WRITE.map((_, row) =>
            row < n
              ? WRITE.slice(0, row + 1).map((w, col) => {
                  const fresh = cache === "off" || col === row;
                  return (
                    <g key={`${row}-${col}`} className="lab-move">
                      <rect
                        x={12 + col * 54}
                        y={10 + row * 27}
                        width={50}
                        height={22}
                        rx={5}
                        fill={fresh ? INK.a : INK.c}
                        fillOpacity={fresh ? 0.32 : 0.12}
                        stroke={fresh ? INK.a : INK.c}
                        strokeOpacity={fresh ? 1 : 0.5}
                      />
                      <text
                        x={37 + col * 54}
                        y={25 + row * 27}
                        textAnchor="middle"
                        fontSize="10"
                        fill={INK.ink}
                      >
                        {w}
                      </text>
                    </g>
                  );
                })
              : null,
          )}
        </Canvas>
      }
      player={player}
      say={
        cache === "off" ? (
          <>
            To write word {n + 1}, the model works out keys and values for all {n} words again.
            Orange boxes are work done; most of it is repeated.
          </>
        ) : (
          <>
            The keys and values of old words never change, so they're kept (green). Only the newest
            word needs work.
          </>
        )
      }
      controls={
        <>
          <Choice
            label="KV cache"
            value={cache}
            options={[
              { id: "off", label: "Without the cache" },
              { id: "on", label: "With the cache" },
            ]}
            onChange={setCache}
          />
          <p className="text-[0.78rem] text-muted">
            The price is memory: the cache grows with every word, for every layer.
          </p>
        </>
      }
      readouts={
        <>
          <Readout label="Work so far" value={`${work} boxes`} tone="a" />
          <Readout
            label="For 1,000 words"
            value={cache === "on" ? "1,000 boxes" : "5,00,500 boxes"}
            tone={cache === "on" ? "c" : "a"}
          />
        </>
      }
    />
  );
}

/* -------------------------------------------------------------------- RAG: chunking */

const DOC = [
  "Refunds are paid to the card used for the order.",
  "They take 5 to 7 working days.",
  "Food orders can be refunded only if a report is made within 24 hours.",
  "Photos help us decide faster.",
  "Gift cards are never refunded.",
  "For damaged goods, keep the box until the courier collects it.",
];
/** A document cut into pieces, and which piece answers the question. */
export function ChunkingLab() {
  const [size, setSize] = useState(2);
  const [overlap, setOverlap] = useState(0);
  const safe = Math.min(overlap, size - 1);
  const chunks = useMemo(() => {
    const out: number[][] = [];
    for (let i = 0; i < DOC.length; i += size - safe) {
      out.push(Array.from({ length: size }, (_, k) => i + k).filter((k) => k < DOC.length));
      if (i + size >= DOC.length) break;
    }
    return out;
  }, [size, safe]);
  const player = usePlayer(chunks.length + 1, 900);
  const s = player.step;
  // The question needs sentences 3 and 4 (0-based 2 and 3) together.
  const whole = chunks.findIndex((c) => c.includes(2) && c.includes(3));
  const words = (c: number[]) => c.reduce((n, i) => n + (DOC[i]?.split(" ").length ?? 0), 0);
  const chunk = chunks[Math.min(s, chunks.length) - 1];
  return (
    <Machine
      stepName="chunk"
      stage={
        <div
          role="img"
          aria-label={`${chunks.length} chunks of ${size} sentences`}
          className="grid min-h-60 min-w-0 content-start gap-1.5 p-3"
        >
          {DOC.map((line, i) => {
            const mine = chunk?.includes(i);
            const key = i === 2 || i === 3;
            return (
              <p
                key={i}
                className="lab-move min-w-0 rounded-md border-l-[3px] px-3 py-1.5 text-[0.84rem] leading-snug break-words text-ink"
                style={{
                  borderColor: mine ? INK.a : key ? INK.c : INK.strong,
                  background: mine
                    ? `color-mix(in srgb, ${INK.a} 16%, transparent)`
                    : key
                      ? `color-mix(in srgb, ${INK.c} 8%, transparent)`
                      : "transparent",
                }}
              >
                {line}
              </p>
            );
          })}
        </div>
      }
      player={player}
      say={
        s === 0 ? (
          <>
            Question: “My food was bad. What should I do for a refund?” The answer needs both green
            lines. Cut the page and see if they stay together.
          </>
        ) : (
          <>
            Chunk {s} of {chunks.length}: {words(chunk ?? [])} words.{" "}
            {whole === s - 1
              ? "Both green lines are here, so one search can answer it all."
              : whole < 0 && s === chunks.length
                ? "No chunk holds both green lines. The answer will miss half."
                : ""}
          </>
        )
      }
      controls={
        <>
          <Slider
            label="Sentences per chunk"
            value={size}
            min={1}
            max={6}
            step={1}
            digits={0}
            onChange={(v) => {
              setSize(v);
              player.go(0);
            }}
          />
          <Slider
            label="Overlap (sentences repeated)"
            value={safe}
            min={0}
            max={Math.max(1, size - 1)}
            step={1}
            digits={0}
            onChange={(v) => {
              setOverlap(v);
              player.go(0);
            }}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Chunks" value={String(chunks.length)} tone="b" />
          <Readout
            label="Answer in one piece"
            value={whole >= 0 ? "Yes" : "No"}
            tone={whole >= 0 ? "c" : "a"}
          />
        </>
      }
    />
  );
}

/** Search by closeness, checking all points or only the promising cells. */
export function VectorSearchLab() {
  const [probe, setProbe] = useState(1);
  const [qx, setQx] = useState(212);
  const data = useMemo(() => {
    const rng = seeded(61);
    const homes = [
      [70, 60],
      [200, 46],
      [340, 70],
      [92, 176],
      [222, 170],
      [360, 180],
    ] as const;
    const points = Array.from({ length: 120 }, (_, i) => {
      const [hx, hy] = homes[i % 6] ?? [0, 0];
      return {
        x: clamp(hx + rng.normal() * 34, 10, 430),
        y: clamp(hy + rng.normal() * 26, 10, 230),
      };
    });
    const owner = points.map((p) =>
      homes.reduce(
        (b, h, i) =>
          Math.hypot(h[0] - p.x, h[1] - p.y) <
          Math.hypot((homes[b]?.[0] ?? 0) - p.x, (homes[b]?.[1] ?? 0) - p.y)
            ? i
            : b,
        0,
      ),
    );
    return { homes, points, owner };
  }, []);
  const q = { x: qx, y: 112 };
  const order = data.homes
    .map((h, i) => ({ i, d: Math.hypot(h[0] - q.x, h[1] - q.y) }))
    .sort((a, b) => a.d - b.d)
    .map((o) => o.i);
  const player = usePlayer(4, 1300);
  const s = player.step;
  const open = order.slice(0, probe);
  const dist = (p: { x: number; y: number }) => Math.hypot(p.x - q.x, p.y - q.y);
  const truth = data.points
    .map((p, i) => ({ i, d: dist(p) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 5)
    .map((o) => o.i);
  const looked = data.points
    .map((p, i) => ({ i, d: dist(p) }))
    .filter((o) => open.includes(data.owner[o.i] ?? -1));
  const found = [...looked]
    .sort((a, b) => a.d - b.d)
    .slice(0, 5)
    .map((o) => o.i);
  const hits = found.filter((i) => truth.includes(i)).length;
  return (
    <Machine
      stage={
        <Canvas
          w={440}
          h={240}
          label={`Checked ${looked.length} of 120 points and found ${hits} of the true 5 nearest`}
          onPointer={(x) => setQx(clamp(x, 20, 420))}
        >
          {s >= 1 &&
            data.homes.map((h, i) => (
              <circle
                key={i}
                cx={h[0]}
                cy={h[1]}
                r={62}
                fill={INK.b}
                fillOpacity={s >= 2 && open.includes(i) ? 0.15 : 0.03}
                stroke={INK.b}
                strokeOpacity={s >= 2 && open.includes(i) ? 1 : 0.3}
                className="lab-move"
              />
            ))}
          {data.points.map((p, i) => {
            const got = s >= 3 && found.includes(i);
            const missed = s >= 3 && truth.includes(i) && !got;
            const dim = s >= 2 && !open.includes(data.owner[i] ?? -1);
            return (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={got || missed ? 6 : 3.5}
                fill={got ? INK.c : missed ? INK.canvas : INK.ink}
                fillOpacity={got || missed ? 1 : dim ? 0.18 : 0.6}
                stroke={got ? INK.c : missed ? INK.a : "none"}
                strokeWidth={2.25}
                className="lab-move"
              />
            );
          })}
          <path
            d={`M${q.x - 8},${q.y}h16M${q.x},${q.y - 8}v16`}
            stroke={INK.a}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        </Canvas>
      }
      player={player}
      say={
        [
          <>
            120 document chunks as points, and one question (the orange cross). Drag the question
            anywhere. We want the 5 nearest.
          </>,
          <>
            Checking every point is exact but slow with millions. So group the points into cells
            first, once.
          </>,
          <>
            Now open only the {probe} {probe === 1 ? "cell" : "cells"} nearest the question. The
            faded points are never checked.
          </>,
          <>
            Found {hits} of the true 5 (green) after checking {looked.length} points, not 120.
            {hits < 5 ? " The orange rings sat just over a border, so they were missed." : ""}
          </>,
        ][s]
      }
      controls={
        <>
          <Slider
            label="Cells to open"
            value={probe}
            min={1}
            max={6}
            step={1}
            digits={0}
            onChange={setProbe}
          />
          <Slider
            label="Move the question"
            value={qx}
            min={20}
            max={420}
            step={2}
            digits={0}
            onChange={setQx}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Recall@5" value={`${hits} of 5`} tone={hits === 5 ? "c" : "a"} />
          <Readout label="Points checked" value={`${looked.length} of 120`} tone="b" />
        </>
      }
    />
  );
}

const HITS = [
  { t: "Our refund team works from Pune.", fast: 0.86, careful: 0.12 },
  { t: "Refund form for travel agents (2021).", fast: 0.84, careful: 0.2 },
  { t: "Food refunds need a report within 24 hours.", fast: 0.79, careful: 0.96 },
  { t: "Refunds reach your card in 5 to 7 working days.", fast: 0.77, careful: 0.71 },
  { t: "How to refund a gift you gave.", fast: 0.75, careful: 0.15 },
  { t: "Report a problem with food from the order page.", fast: 0.66, careful: 0.9 },
];
/** A quick search finds candidates; a careful reader puts the best on top. */
export function RerankLab() {
  const [keep, setKeep] = useState(2);
  const player = usePlayer(3, 1600);
  const s = player.step;
  const order = HITS.map((h, i) => ({ ...h, i })).sort((a, b) =>
    s >= 1 ? b.careful - a.careful : b.fast - a.fast,
  );
  const sent = order.slice(0, keep);
  const good = sent.filter((h) => h.careful > 0.85).length;
  return (
    <Machine
      stage={
        <Canvas w={440} h={236} label={`${good} of 2 useful passages are in the top ${keep}`}>
          {HITS.map((h, i) => {
            const at1 = order.findIndex((o) => o.i === i);
            const inside = s === 2 && at1 < keep;
            const score = s >= 1 ? h.careful : h.fast;
            return (
              <g
                key={i}
                className="lab-move"
                style={{
                  transform: `translate(12px,${10 + at1 * 37}px)`,
                  transition: "transform 700ms cubic-bezier(.2,.8,.2,1)",
                }}
              >
                <rect
                  width={416}
                  height={31}
                  rx={8}
                  fill={inside ? INK.c : INK.canvas}
                  fillOpacity={inside ? 0.16 : 1}
                  stroke={inside ? INK.c : INK.strong}
                  strokeWidth={inside ? 2 : 1}
                  opacity={s === 2 && !inside ? 0.45 : 1}
                />
                <text x={12} y={20} fontSize="12" fill={INK.ink}>
                  {h.t}
                </text>
                <rect x={318} y={12} width={52} height={7} rx={3.5} fill={INK.line} />
                <rect
                  x={318}
                  y={12}
                  width={52 * score}
                  height={7}
                  rx={3.5}
                  fill={s >= 1 ? INK.a : INK.b}
                  className="lab-bar"
                />
                <text
                  x={406}
                  y={20}
                  textAnchor="end"
                  fontSize="11"
                  fontFamily={mono}
                  fill={INK.ink}
                >
                  {fmt(score)}
                </text>
              </g>
            );
          })}
        </Canvas>
      }
      player={player}
      say={
        [
          <>
            Question: “My food was bad, how do I get my money back?” The fast search ranks anything
            that says “refund” highly. The best passage is only third.
          </>,
          <>
            A reranker reads the question and each passage together, slowly and carefully. Watch the
            order change.
          </>,
          <>
            Only the top {keep} go to the model.{" "}
            {good === 2
              ? "Both useful passages made it."
              : "One useful passage was left out: keep more, or lose part of the answer."}
          </>,
        ][s]
      }
      controls={
        <Slider
          label="Passages to send to the model"
          value={keep}
          min={1}
          max={6}
          step={1}
          digits={0}
          onChange={setKeep}
        />
      }
      readouts={
        <>
          <Readout label="Useful ones sent" value={`${good} of 2`} tone={good === 2 ? "c" : "a"} />
          <Readout label="Distracting ones sent" value={String(keep - good)} tone="d" />
        </>
      }
    />
  );
}
