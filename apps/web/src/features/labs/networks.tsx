import { useMemo, useState } from "react";
import { Axes, Canvas, Choice, Dot, Readout, Slider } from "./kit";
import { INK, at, clamp, fmt, plot, seeded, sigmoid } from "./math";
import { Machine } from "./player";
import { usePlayer } from "./use-player";

const mono = "var(--font-mono, monospace)";

/* ---------------------------------------------------------- A small network, by hand */

const W1 = [
  [0.6, -0.4],
  [0.9, 0.2],
  [-0.5, 0.8],
] as const;
const B1 = [0.1, -0.3, 0.2] as const;
const W2 = [0.7, -0.9, 1.1] as const;
const B2 = -0.2;
const relu = (v: number) => Math.max(0, v);

function forward(x1: number, x2: number) {
  const z = W1.map((row, i) => row[0] * x1 + row[1] * x2 + at(B1, i));
  const h = z.map(relu);
  const out = h.reduce((s, v, i) => s + v * at(W2, i), B2);
  return { z, h, out, p: sigmoid(out) };
}
const INPUT_AT = [70, 170];
const HIDDEN_AT = [40, 120, 200];

function Node({
  x,
  y,
  value,
  name,
  on,
  color,
}: {
  x: number;
  y: number;
  value: string;
  name: string;
  on: boolean;
  color: string;
}) {
  return (
    <g className="lab-move" opacity={on ? 1 : 0.4}>
      <circle cx={x} cy={y} r={23} fill={INK.canvas} stroke={color} strokeWidth={on ? 2.75 : 1.5} />
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        fontSize="12"
        fontWeight="600"
        fontFamily={mono}
        fill={INK.ink}
      >
        {value}
      </text>
      <text x={x} y={y + 37} textAnchor="middle" fontSize="10" fill={INK.muted}>
        {name}
      </text>
    </g>
  );
}

/** Numbers walking left to right through a tiny network. */
export function ForwardPassLab() {
  const [x1, setX1] = useState(1);
  const [x2, setX2] = useState(0.5);
  const f = forward(x1, x2);
  const player = usePlayer(6, 1300);
  const s = player.step;
  const active = s >= 1 && s <= 3 ? s - 1 : -1;
  const say = [
    <>Two numbers go in. Each line carries a number and multiplies it by the line's weight.</>,
    ...[0, 1, 2].map((i) => (
      <>
        Hidden {i + 1}: ({fmt(at(W1[i] ?? [], 0), 1)} × {fmt(x1, 1)}) + (
        {fmt(at(W1[i] ?? [], 1), 1)} × {fmt(x2, 1)}) + {fmt(at(B1, i), 1)} = {fmt(at(f.z, i))}.{" "}
        {at(f.z, i) < 0 ? "It's negative, so ReLU makes it 0." : "It's positive, so ReLU keeps it."}
      </>
    )),
    <>
      The output adds up the three hidden numbers, each times its weight, plus a bias: {fmt(f.out)}.
    </>,
    <>
      The sigmoid squeezes {fmt(f.out)} into a chance between 0 and 1: <b>{fmt(f.p)}</b>.
    </>,
  ];
  return (
    <Machine
      stage={
        <Canvas w={460} h={250} label={`Inputs ${fmt(x1, 1)} and ${fmt(x2, 1)} give ${fmt(f.p)}`}>
          {W1.map((row, i) =>
            row.map((w, j) => (
              <line
                key={`${i}${j}`}
                x1={83}
                y1={at(INPUT_AT, j)}
                x2={207}
                y2={at(HIDDEN_AT, i)}
                stroke={w > 0 ? INK.b : INK.a}
                strokeWidth={Math.abs(w) * 4}
                strokeOpacity={active === i ? 0.95 : 0.22}
                strokeLinecap="round"
              />
            )),
          )}
          {W2.map((w, i) => (
            <line
              key={i}
              x1={253}
              y1={at(HIDDEN_AT, i)}
              x2={347}
              y2={120}
              stroke={w > 0 ? INK.b : INK.a}
              strokeWidth={Math.abs(w) * 4}
              strokeOpacity={s === 4 ? 0.95 : 0.22}
              strokeLinecap="round"
            />
          ))}
          <Node x={60} y={70} value={fmt(x1, 1)} name="input 1" on color={INK.ink} />
          <Node x={60} y={170} value={fmt(x2, 1)} name="input 2" on color={INK.ink} />
          {HIDDEN_AT.map((y, i) => (
            <Node
              key={i}
              x={230}
              y={y}
              value={s > i ? fmt(at(f.h, i)) : "?"}
              name=""
              on={s > i}
              color={INK.d}
            />
          ))}
          <Node
            x={370}
            y={120}
            value={s >= 5 ? fmt(f.p) : s === 4 ? fmt(f.out) : "?"}
            name={s >= 5 ? "chance" : "output"}
            on={s >= 4}
            color={INK.c}
          />
        </Canvas>
      }
      player={player}
      say={say[s]}
      controls={
        <>
          <Slider
            label="Input 1"
            value={x1}
            min={-2}
            max={2}
            step={0.1}
            digits={1}
            onChange={setX1}
          />
          <Slider
            label="Input 2"
            value={x2}
            min={-2}
            max={2}
            step={0.1}
            digits={1}
            onChange={setX2}
          />
          <p className="text-[0.78rem] text-muted">
            Blue lines are positive weights, orange are negative. Thicker is stronger.
          </p>
        </>
      }
      code={{
        lines: [
          "z = W1 @ x + b1",
          "h = np.maximum(0, z)",
          "out = W2 @ h + b2",
          "p = 1 / (1 + np.exp(-out))",
        ],
        active: s === 0 ? -1 : s <= 3 ? (at(f.z, s - 1) < 0 ? 1 : 0) : s - 2,
      }}
    />
  );
}

/** Blame walking right to left: the chain rule, one link at a time. */
export function BackpropLab() {
  const [target, setTarget] = useState<"1" | "0">("1");
  const [rounds, setRounds] = useState(0);
  const y = Number(target);
  const x = 1.5;
  // One input, one hidden unit, one output, so every link can be read.
  const trained = useMemo(() => {
    let [w1, w2] = [0.4, 0.6];
    const out: {
      w1: number;
      w2: number;
      h: number;
      p: number;
      loss: number;
      gp: number;
      gz: number;
      gh: number;
      gw1: number;
      gw2: number;
    }[] = [];
    for (let i = 0; i <= 30; i++) {
      const h = Math.tanh(w1 * x);
      const z = w2 * h;
      const p = sigmoid(z);
      const loss = -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      const gz = p - y;
      const gp = gz / Math.max(1e-9, p * (1 - p));
      const gh = gz * w2;
      const gw1 = gh * (1 - h * h) * x;
      const gw2 = gz * h;
      out.push({ w1, w2, h, p, loss, gp, gz, gh, gw1, gw2 });
      w1 -= 0.8 * gw1;
      w2 -= 0.8 * gw2;
    }
    return out;
  }, [y]);
  const f = trained[rounds] ?? trained[0];
  const player = usePlayer(6, 1500);
  const s = player.step;
  if (!f) return null;
  const boxes = [
    { x: 14, name: "x", v: x, g: null as number | null },
    { x: 104, name: "h = tanh(w₁x)", v: f.h, g: f.gh },
    { x: 214, name: "p = σ(w₂h)", v: f.p, g: f.gz },
    { x: 330, name: "loss", v: f.loss, g: 1 },
  ];
  const lit = s === 0 ? -1 : s === 1 ? 3 : s <= 3 ? 2 : s === 4 ? 1 : -2;
  const say = [
    <>
      Forward first: x becomes h, h becomes the guess p = {fmt(f.p)}. The answer should be {y}, so
      the loss is {fmt(f.loss)}.
    </>,
    <>Now walk back. The loss is the thing we want smaller, so its own slope is 1.</>,
    <>
      At the output the blame is p − y = {fmt(f.p)} − {y} = <b>{fmt(f.gz)}</b>.{" "}
      {f.gz < 0 ? "Negative means the output should go up." : "Positive means it should come down."}
    </>,
    <>
      Weight w₂ is to blame by {fmt(f.gz)} × h ({fmt(f.h)}) = <b>{fmt(f.gw2)}</b>. An input near 0
      would get no blame.
    </>,
    <>
      Pass the blame back through w₂: {fmt(f.gz)} × {fmt(f.w2)} = {fmt(f.gh)}. Then through tanh and
      x, so w₁ gets <b>{fmt(f.gw1)}</b>.
    </>,
    <>
      Each weight steps against its blame: w₁ becomes {fmt(f.w1 - 0.8 * f.gw1)}, w₂ becomes{" "}
      {fmt(f.w2 - 0.8 * f.gw2)}. Train more with the slider.
    </>,
  ];
  return (
    <Machine
      stage={
        <Canvas w={440} h={190} label={`Guess ${fmt(f.p)}, target ${y}, loss ${fmt(f.loss)}`}>
          {boxes.map((b, i) => (
            <g key={b.name}>
              {i < 3 && (
                <>
                  <path
                    d={`M${b.x + 74},74H${(boxes[i + 1]?.x ?? 0) - 5}`}
                    stroke={INK.strong}
                    strokeWidth={2}
                    markerEnd="url(#bp-f)"
                  />
                  <path
                    d={`M${(boxes[i + 1]?.x ?? 0) - 3},112H${b.x + 78}`}
                    stroke={INK.a}
                    strokeWidth={2.5}
                    strokeOpacity={s > 0 && s >= at([4, 3, 1], i) ? 1 : 0.12}
                    markerEnd="url(#bp-b)"
                    className="lab-move"
                  />
                </>
              )}
              <rect
                x={b.x}
                y={56}
                width={74}
                height={74}
                rx={12}
                fill={INK.canvas}
                stroke={lit === i ? INK.a : INK.strong}
                strokeWidth={lit === i ? 2.75 : 1.5}
              />
              <text
                x={b.x + 37}
                y={84}
                textAnchor="middle"
                fontSize="15"
                fontWeight="600"
                fontFamily={mono}
                fill={INK.ink}
              >
                {fmt(b.v)}
              </text>
              {b.g !== null && s > 0 && (i === 3 || (i === 2 && s >= 2) || (i === 1 && s >= 4)) && (
                <text
                  x={b.x + 37}
                  y={112}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="600"
                  fontFamily={mono}
                  fill={INK.a}
                >
                  {fmt(b.g)}
                </text>
              )}
              <text x={b.x + 37} y={148} textAnchor="middle" fontSize="10" fill={INK.muted}>
                {b.name}
              </text>
            </g>
          ))}
          <text x={142} y={30} textAnchor="end" fontSize="11" fill={INK.muted}>
            w₁ = {fmt(f.w1)}
          </text>
          <text x={260} y={30} textAnchor="end" fontSize="11" fill={INK.muted}>
            w₂ = {fmt(f.w2)}
          </text>
          <defs>
            <marker
              id="bp-f"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0 0L8 4L0 8z" fill={INK.strong} />
            </marker>
            <marker
              id="bp-b"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M0 0L8 4L0 8z" fill={INK.a} />
            </marker>
          </defs>
        </Canvas>
      }
      player={player}
      say={say[s]}
      controls={
        <>
          <Choice
            label="Right answer"
            value={target}
            options={[
              { id: "1", label: "Answer is 1" },
              { id: "0", label: "Answer is 0" },
            ]}
            onChange={(v) => {
              setTarget(v);
              setRounds(0);
            }}
          />
          <Slider
            label="Training rounds done"
            value={rounds}
            min={0}
            max={30}
            step={1}
            digits={0}
            onChange={setRounds}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Guess p" value={fmt(f.p, 3)} tone="b" />
          <Readout label="Loss" value={fmt(f.loss, 3)} tone="a" />
        </>
      }
    />
  );
}

/** How much of the blame is left at each layer on the way back. */
export function VanishingGradientLab() {
  const [layers, setLayers] = useState(12);
  const [kind, setKind] = useState<"sigmoid" | "relu" | "residual">("sigmoid");
  const [weight, setWeight] = useState(1);
  const player = usePlayer(layers + 1, 260);
  const factor =
    kind === "sigmoid"
      ? 0.21 * weight
      : kind === "relu"
        ? 0.93 * weight
        : 1 + 0.06 * (weight - 0.9);
  const sizes = Array.from({ length: layers }, (_, i) => factor ** (layers - 1 - i));
  const seen = player.step;
  const first = at(sizes, 0);
  const w = 430 / layers;
  const bar = (v: number) => clamp(150 + 22 * Math.log10(Math.max(v, 1e-12)), 2, 178);
  return (
    <Machine
      stepName="layer"
      stage={
        <Canvas
          w={460}
          h={230}
          label={`${layers} layers. The first layer receives ${first.toExponential(1)} of the blame`}
        >
          {sizes.map((v, i) => {
            const on = layers - i <= seen;
            const h = on ? bar(v) : 0;
            const bad = v < 0.01 || v > 100;
            return (
              <g key={i}>
                <rect
                  x={15 + i * w + w * 0.14}
                  y={196 - h}
                  width={w * 0.72}
                  height={h}
                  rx={3}
                  fill={bad ? INK.a : INK.c}
                  fillOpacity={0.85}
                  className="lab-bar"
                />
                <rect
                  x={15 + i * w + w * 0.14}
                  y={196}
                  width={w * 0.72}
                  height={5}
                  rx={2}
                  fill={INK.strong}
                />
              </g>
            );
          })}
          <text x={15} y={218} fontSize="10.5" fill={INK.muted}>
            layer 1 (near the input)
          </text>
          <text x={445} y={218} fontSize="10.5" textAnchor="end" fill={INK.muted}>
            layer {layers} (near the loss)
          </text>
          <text x={15} y={14} fontSize="10.5" fill={INK.muted}>
            Size of the gradient (each step up is about ten times more)
          </text>
        </Canvas>
      }
      player={player}
      say={
        seen === 0 ? (
          <>The blame starts at the right, beside the loss, and walks left. Press Play.</>
        ) : seen < layers ? (
          <>
            Each layer multiplies the blame by about {fmt(factor)}. After {seen} layers,{" "}
            {Math.max(factor ** (seen - 1), 0).toPrecision(2)} of it is left.
          </>
        ) : first < 0.01 ? (
          <>
            The first layers get almost nothing, so they stop learning. That's the vanishing
            gradient.
          </>
        ) : first > 100 ? (
          <>
            The blame grew at every layer. Steps become huge and training blows up: the exploding
            gradient.
          </>
        ) : (
          <>Every layer still gets a useful share, so the whole network can learn.</>
        )
      }
      controls={
        <>
          <Choice
            label="Layer type"
            value={kind}
            options={[
              { id: "sigmoid", label: "Sigmoid" },
              { id: "relu", label: "ReLU" },
              { id: "residual", label: "With skip links" },
            ]}
            onChange={setKind}
          />
          <Slider
            label="Layers"
            value={layers}
            min={3}
            max={30}
            step={1}
            digits={0}
            onChange={setLayers}
          />
          <Slider
            label="Typical weight"
            value={weight}
            min={0.5}
            max={2}
            step={0.05}
            onChange={setWeight}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Times per layer" value={fmt(factor)} tone="b" />
          <Readout
            label="Left at layer 1"
            value={first.toPrecision(2)}
            tone={first < 0.01 || first > 100 ? "a" : "c"}
          />
        </>
      }
    />
  );
}

/** Random units switched off each step, so no unit can carry the whole answer. */
export function DropoutLab() {
  const [rate, setRate] = useState(0.4);
  const [mode, setMode] = useState<"train" | "use">("train");
  const player = usePlayer(24, 650);
  const rng = seeded(100 + player.step * 7);
  const layers = [4, 8, 8, 3];
  const keep = layers.map((n, l) =>
    Array.from({ length: n }, () =>
      l === 0 || l === 3 || mode === "use" ? true : rng.next() >= rate,
    ),
  );
  const on = keep.slice(1, 3).flat().filter(Boolean).length;
  const pos = (l: number, i: number): [number, number] => [
    50 + l * 118,
    118 + (i - ((layers[l] ?? 1) - 1) / 2) * 27,
  ];
  return (
    <Machine
      stepName="batch"
      stage={
        <Canvas w={455} h={236} label={`${on} of 16 hidden units are working`}>
          {layers.slice(0, 3).flatMap((n, l) =>
            Array.from({ length: n }, (_, i) =>
              Array.from({ length: layers[l + 1] ?? 0 }, (_, j) => {
                const [x1, y1] = pos(l, i);
                const [x2, y2] = pos(l + 1, j);
                const live = keep[l]?.[i] && keep[l + 1]?.[j];
                return (
                  <line
                    key={`${l}${i}${j}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={INK.b}
                    strokeWidth={1}
                    strokeOpacity={live ? 0.4 : 0.04}
                    className="lab-move"
                  />
                );
              }),
            ),
          )}
          {layers.flatMap((n, l) =>
            Array.from({ length: n }, (_, i) => {
              const [x, y] = pos(l, i);
              const live = keep[l]?.[i];
              return (
                <g key={`n${l}${i}`} className="lab-move">
                  <circle
                    cx={x}
                    cy={y}
                    r={9.5}
                    fill={live ? INK.c : INK.canvas}
                    fillOpacity={live ? 0.85 : 1}
                    stroke={live ? INK.c : INK.strong}
                    strokeWidth={1.5}
                    strokeDasharray={live ? "" : "3 3"}
                  />
                  {!live && (
                    <path
                      d={`M${x - 4},${y - 4}l8,8M${x + 4},${y - 4}l-8,8`}
                      stroke={INK.muted}
                      strokeWidth={1.5}
                    />
                  )}
                </g>
              );
            }),
          )}
        </Canvas>
      }
      player={player}
      say={
        mode === "use" ? (
          <>
            When the model is used, every unit works. Nothing is dropped, so the same input always
            gives the same answer.
          </>
        ) : (
          <>
            Batch {player.step + 1}: a different {16 - on} units sit out. The rest must learn to
            cope without them, so the network can't lean on a single unit.
          </>
        )
      }
      controls={
        <>
          <Choice
            label="Mode"
            value={mode}
            options={[
              { id: "train", label: "Training" },
              { id: "use", label: "Using the model" },
            ]}
            onChange={setMode}
          />
          <Slider
            label="Dropout rate"
            value={rate}
            min={0}
            max={0.9}
            step={0.05}
            onChange={setRate}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Units working" value={`${on} of 16`} tone="c" />
          <Readout
            label="Kept units scaled by"
            value={mode === "use" ? "1.00" : fmt(1 / Math.max(0.1, 1 - rate))}
            tone="b"
          />
        </>
      }
    />
  );
}

const BATCH = (() => {
  const rng = seeded(44);
  return Array.from({ length: 60 }, () => rng.normal());
})();
/** A layer's numbers pulled back to a friendly range, then stretched the way it likes. */
export function BatchNormLab() {
  const [mean, setMean] = useState(3.2);
  const [spread, setSpread] = useState(2.4);
  const [gamma, setGamma] = useState(1);
  const [beta, setBeta] = useState(0);
  const player = usePlayer(4, 1500);
  const s = player.step;
  const raw = BATCH.map((v) => v * spread + mean);
  const m = raw.reduce((a, b) => a + b, 0) / raw.length;
  const sd = Math.sqrt(raw.reduce((a, b) => a + (b - m) ** 2, 0) / raw.length + 1e-5);
  const shown = raw.map((v) =>
    s === 0 ? v : s === 1 ? v - m : s === 2 ? (v - m) / sd : gamma * ((v - m) / sd) + beta,
  );
  const p = plot([-10, 14], [0, 16], { w: 440, h: 210, pad: 22 });
  const bins = new Map<number, number>();
  const avg = shown.reduce((a, b) => a + b, 0) / shown.length;
  const dev = Math.sqrt(shown.reduce((a, b) => a + (b - avg) ** 2, 0) / shown.length);
  return (
    <Machine
      stage={
        <Canvas w={440} h={210} label={`Mean ${fmt(avg)}, spread ${fmt(dev)}`}>
          <Axes p={p} ticks={6} grid={false} />
          <rect
            x={p.sx(-1)}
            y={22}
            width={p.sx(1) - p.sx(-1)}
            height={166}
            fill={INK.c}
            fillOpacity={0.1}
          />
          {shown.map((v, i) => {
            const bin = Math.round(v * 2) / 2;
            const n = bins.get(bin) ?? 0;
            bins.set(bin, n + 1);
            return (
              <Dot
                key={i}
                tale={{
                  title: `One neuron's number, example ${i + 1}.`,
                  values: `${fmt(at(raw, i))} at first, now ${fmt(v)}`,
                  means: `It's ${fmt((at(raw, i) - m) / sd)} spreads from the batch's mean of ${fmt(m)}. After normalising, that distance is all that's left of it.`,
                }}
                cx={clamp(p.sx(bin), 6, 434)}
                cy={184 - n * 8.6}
                r={4}
                fill={INK.b}
                stroke={INK.canvas}
                className="lab-move"
              />
            );
          })}
          <line
            x1={clamp(p.sx(avg), 4, 436)}
            x2={clamp(p.sx(avg), 4, 436)}
            y1={18}
            y2={188}
            stroke={INK.a}
            strokeWidth={2}
            className="lab-move"
          />
        </Canvas>
      }
      player={player}
      say={
        [
          <>
            One unit's output for 60 examples. They sit around {fmt(m, 1)} and are spread wide,
            which makes the next layer's job harder.
          </>,
          <>Subtract the batch's average ({fmt(m)}). The numbers now sit around 0.</>,
          <>
            Divide by the batch's spread ({fmt(sd)}). Most now fall in the green band, between −1
            and 1.
          </>,
          <>
            Last, the layer may stretch by γ and move by β, two numbers it learns. So nothing is
            lost: it can undo the change if that helps.
          </>,
        ][s]
      }
      controls={
        <>
          <Slider
            label="Where the raw numbers sit"
            value={mean}
            min={-4}
            max={6}
            step={0.1}
            digits={1}
            onChange={setMean}
          />
          <Slider
            label="How spread out they are"
            value={spread}
            min={0.3}
            max={3}
            step={0.1}
            digits={1}
            onChange={setSpread}
          />
          <Slider
            label="Learned stretch γ"
            value={gamma}
            min={0.2}
            max={3}
            step={0.1}
            digits={1}
            onChange={setGamma}
          />
          <Slider
            label="Learned shift β"
            value={beta}
            min={-3}
            max={3}
            step={0.1}
            digits={1}
            onChange={setBeta}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Average now" value={fmt(avg)} tone="a" />
          <Readout label="Spread now" value={fmt(dev)} tone="b" />
        </>
      }
      code={{
        lines: [
          "# x: one unit, a batch of 60",
          "x = x - x.mean()",
          "x = x / x.std()",
          "x = gamma * x + beta",
        ],
        active: s,
      }}
    />
  );
}

/* ---------------------------------------------------------------- Pictures and noise */

/** A 12 by 12 leaf, drawn by us, that the image machines work on. */
const LEAF = (() => {
  const out: number[] = [];
  for (let r = 0; r < 12; r++)
    for (let c = 0; c < 12; c++) {
      const x = (c - 5.5) / 5.5;
      const y = (r - 5.5) / 5.5;
      const u = (x + y) / Math.SQRT2;
      const v = (x - y) / Math.SQRT2;
      const inside = (v / 0.98) ** 2 + (u / 0.52) ** 2 < 1;
      const vein = Math.abs(u) < 0.09 && Math.abs(v) < 0.95;
      out.push(inside ? (vein ? 0.35 : 0.92 - 0.25 * Math.abs(u)) : 0.06);
    }
  return out;
})();
const NOISE = (() => {
  const rng = seeded(77);
  return Array.from({ length: 144 }, () => rng.normal());
})();

function Pixels({
  values,
  x,
  y,
  size,
  color = INK.c,
  dim,
}: {
  values: readonly number[];
  x: number;
  y: number;
  size: number;
  color?: string;
  dim?: (i: number) => boolean;
}) {
  const n = Math.round(Math.sqrt(values.length));
  const cell = size / n;
  return (
    <g>
      <rect
        x={x - 1}
        y={y - 1}
        width={size + 2}
        height={size + 2}
        fill={INK.canvas}
        stroke={INK.strong}
      />
      {values.map((v, i) => (
        <rect
          key={i}
          x={x + (i % n) * cell}
          y={y + Math.floor(i / n) * cell}
          width={cell + 0.4}
          height={cell + 0.4}
          fill={color}
          fillOpacity={clamp(v, 0, 1) * (dim?.(i) ? 0.2 : 1)}
        />
      ))}
    </g>
  );
}

/** Noise added until nothing is left, then taken away a little at a time. */
export function DiffusionLab() {
  const steps = 24;
  const [way, setWay] = useState<"destroy" | "create">("create");
  const player = usePlayer(steps + 1, 170);
  const t = way === "destroy" ? player.step : steps - player.step;
  const keep = Math.cos(((t / steps) * Math.PI) / 2) ** 2;
  const mixed = LEAF.map(
    (v, i) => Math.sqrt(keep) * (v - 0.4) + Math.sqrt(1 - keep) * at(NOISE, i) * 0.42 + 0.4,
  );
  const p = plot([0, steps], [0, 1], { w: 210, h: 190, pad: 26 });
  return (
    <Machine
      stage={
        <Canvas
          w={450}
          h={220}
          label={`Step ${t} of noise: ${Math.round(keep * 100)}% of the picture is left`}
        >
          <Pixels values={mixed} x={18} y={14} size={190} />
          <g transform="translate(228,8)">
            <Axes p={p} ticks={4} grid={false} />
            <path
              d={p.path(
                Array.from(
                  { length: steps + 1 },
                  (_, i) => [i, Math.cos(((i / steps) * Math.PI) / 2) ** 2] as const,
                ),
              )}
              fill="none"
              stroke={INK.c}
              strokeWidth={2.25}
            />
            <circle
              cx={p.sx(t)}
              cy={p.sy(keep)}
              r={6}
              fill={INK.a}
              stroke={INK.canvas}
              strokeWidth={2}
              className="lab-move"
            />
            <text x={105} y={206} textAnchor="middle" fontSize="10" fill={INK.muted}>
              noise steps
            </text>
            <text x={30} y={16} fontSize="10" fill={INK.muted}>
              share of the picture left
            </text>
          </g>
        </Canvas>
      }
      player={player}
      say={
        way === "destroy" ? (
          player.step === 0 ? (
            <>A clean picture. Training starts by ruining pictures like this one in small steps.</>
          ) : t === steps ? (
            <>
              Pure noise: nothing of the leaf is left. The model has seen every step on the way
              here.
            </>
          ) : (
            <>
              A little more noise goes in at each step. The model's homework: look at this and guess
              the noise that was added.
            </>
          )
        ) : player.step === 0 ? (
          <>To make a new picture, start from pure noise and run the steps backwards.</>
        ) : t === 0 ? (
          <>
            A leaf. A real model adds a caption's meaning at every step, which decides what appears.
          </>
        ) : (
          <>
            The model guesses the noise in this picture and removes part of it. The shape comes
            first, details last.
          </>
        )
      }
      controls={
        <Choice
          label="Direction"
          value={way}
          options={[
            { id: "create", label: "Noise to picture" },
            { id: "destroy", label: "Picture to noise" },
          ]}
          onChange={(v) => {
            setWay(v);
            player.go(0);
          }}
        />
      }
      readouts={
        <>
          <Readout label="Picture left" value={`${Math.round(keep * 100)}%`} tone="c" />
          <Readout label="Noise" value={`${Math.round((1 - keep) * 100)}%`} tone="a" />
        </>
      }
    />
  );
}

/** Squeeze a picture through a narrow middle, and see what survives. */
export function AutoencoderLab() {
  const [width, setWidth] = useState(3);
  const player = usePlayer(4, 1200);
  const s = player.step;
  // The best possible squeeze for one picture: its strongest row patterns (a truncated SVD).
  const layers = useMemo(() => {
    const n = 12;
    const rest = LEAF.slice();
    const out: number[][] = [];
    for (let k = 0; k < 8; k++) {
      let v = Array.from({ length: n }, (_, i) => 1 + ((i * 7) % 5) / 10);
      let u = Array<number>(n).fill(0);
      let sigma = 0;
      for (let it = 0; it < 60; it++) {
        u = u.map((_, r) => v.reduce((sum, vc, c) => sum + at(rest, r * n + c) * vc, 0));
        const nu = Math.hypot(...u) || 1;
        u = u.map((q) => q / nu);
        v = v.map((_, c) => u.reduce((sum, ur, r) => sum + at(rest, r * n + c) * ur, 0));
        sigma = Math.hypot(...v) || 1e-9;
        v = v.map((q) => q / sigma);
      }
      const layer = Array.from(
        { length: n * n },
        (_, i) => sigma * at(u, Math.floor(i / n)) * at(v, i % n),
      );
      layer.forEach((q, i) => {
        rest[i] = at(rest, i) - q;
      });
      out.push(layer);
    }
    return out;
  }, []);
  const back = LEAF.map((_, i) => layers.slice(0, width).reduce((sum, l) => sum + at(l, i), 0));
  const miss = LEAF.reduce((sum, v, i) => sum + (v - at(back, i)) ** 2, 0) / 144;
  return (
    <Machine
      stage={
        <Canvas
          w={460}
          h={200}
          label={`A picture squeezed to ${width} patterns. Average miss ${fmt(miss, 4)}`}
        >
          <Pixels values={LEAF} x={14} y={30} size={136} />
          <path
            d={`M160,30L214,${98 - width * 7}V${98 + width * 7}L160,166Z`}
            fill={INK.b}
            fillOpacity={s >= 1 ? 0.22 : 0.06}
            stroke={INK.b}
            className="lab-move"
          />
          {Array.from({ length: width }, (_, i) => (
            <circle
              key={i}
              cx={231}
              cy={98 + (i - (width - 1) / 2) * 15}
              r={6}
              fill={INK.a}
              opacity={s >= 1 ? 1 : 0.15}
              className="lab-move"
            />
          ))}
          <path
            d={`M248,${98 - width * 7}L302,30V166L248,${98 + width * 7}Z`}
            fill={INK.c}
            fillOpacity={s >= 2 ? 0.22 : 0.06}
            stroke={INK.c}
            className="lab-move"
          />
          <g opacity={s >= 2 ? 1 : 0.08} className="lab-move">
            <Pixels values={back} x={312} y={30} size={136} />
          </g>
          <g fontSize="10.5" fill={INK.muted} textAnchor="middle">
            <text x={82} y={186}>
              144 numbers in
            </text>
            <text x={231} y={186}>
              the squeeze
            </text>
            <text x={380} y={186}>
              144 numbers back
            </text>
          </g>
        </Canvas>
      }
      player={player}
      say={
        [
          <>
            A picture is 144 numbers. An autoencoder must pass it through a much narrower middle.
          </>,
          <>
            The encoder keeps only {width} {width === 1 ? "pattern" : "patterns"}. It has to decide
            what matters most.
          </>,
          <>
            The decoder redraws the picture from those patterns alone. It has never seen the
            original.
          </>,
          <>
            What it got wrong is the loss.{" "}
            {width <= 2
              ? "Too narrow: the leaf is a blur."
              : width >= 6
                ? "This wide, it can nearly copy, so it learns less about what matters."
                : "It kept the shape and dropped small details."}
          </>,
        ][s]
      }
      controls={
        <Slider
          label="Width of the middle"
          value={width}
          min={1}
          max={8}
          step={1}
          digits={0}
          onChange={setWidth}
        />
      }
      readouts={
        <>
          <Readout label="Average miss" value={fmt(miss, 4)} tone="a" />
          <Readout label="Numbers kept" value={`${width * 24} of 144`} tone="b" />
        </>
      }
    />
  );
}

/** An image cut into patches, each one treated like a word. */
export function VitPatchesLab() {
  const [size, setSize] = useState<"2" | "3" | "4" | "6">("3");
  const [ask, setAsk] = useState(0);
  const patch = Number(size);
  const per = 12 / patch;
  const count = per * per;
  const chosen = Math.min(ask, count - 1);
  const patches = Array.from({ length: count }, (_, k) => {
    const r0 = Math.floor(k / per) * patch;
    const c0 = (k % per) * patch;
    const px: number[] = [];
    for (let r = 0; r < patch; r++)
      for (let c = 0; c < patch; c++) px.push(at(LEAF, (r0 + r) * 12 + c0 + c));
    return px;
  });
  const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const q = mean(patches[chosen] ?? [0]);
  const raw = patches.map((v) => Math.exp(-Math.abs(mean(v) - q) * 7));
  const sum = raw.reduce((a, b) => a + b, 0);
  const attend = raw.map((v) => v / sum);
  const top = Math.max(...attend);
  const player = usePlayer(3, 1500);
  const s = player.step;
  const cell = 200 / per;
  return (
    <Machine
      stage={
        <Canvas
          w={450}
          h={230}
          label={`${count} patches. Patch ${chosen + 1} looks mostly at patches like itself`}
        >
          <Pixels values={LEAF} x={16} y={14} size={200} />
          {patches.map((_, k) => (
            <rect
              key={k}
              x={16 + (k % per) * cell}
              y={14 + Math.floor(k / per) * cell}
              width={cell}
              height={cell}
              fill={s === 2 ? INK.a : "none"}
              fillOpacity={s === 2 ? (0.75 * at(attend, k)) / top : 0}
              stroke={k === chosen && s > 0 ? INK.ink : INK.a}
              strokeWidth={k === chosen && s > 0 ? 3 : s >= 1 ? 1.25 : 0}
              className="lab-move"
            />
          ))}
          <g opacity={s >= 1 ? 1 : 0.1} className="lab-move">
            {patches.slice(0, 36).map((v, k) => {
              const w = Math.min(30, 200 / Math.ceil(Math.sqrt(Math.min(36, count))));
              const cols = Math.floor(204 / w);
              return (
                <g
                  key={k}
                  transform={`translate(${236 + (k % cols) * w},${24 + Math.floor(k / cols) * w})`}
                >
                  <rect
                    width={w - 4}
                    height={w - 4}
                    rx={3}
                    fill={INK.c}
                    fillOpacity={mean(v)}
                    stroke={k === chosen ? INK.ink : INK.strong}
                    strokeWidth={k === chosen ? 2.25 : 1}
                  />
                </g>
              );
            })}
            <text x={236} y={16} fontSize="10.5" fill={INK.muted}>
              {count} patches, read like a sentence{count > 36 ? " (first 36 shown)" : ""}
            </text>
          </g>
        </Canvas>
      }
      player={player}
      say={
        [
          <>
            A transformer reads a list of tokens. A picture isn't a list, so we need to make one.
          </>,
          <>
            Cut the picture into {count} squares of {patch} by {patch}. Each square becomes one
            token, plus a note of where it was.
          </>,
          <>
            Attention: the outlined patch looks at every other patch at once. Brighter orange means
            it's paying more attention there.
          </>,
        ][s]
      }
      controls={
        <>
          <Choice
            label="Patch size"
            value={size}
            options={[
              { id: "2", label: "2×2" },
              { id: "3", label: "3×3" },
              { id: "4", label: "4×4" },
              { id: "6", label: "6×6" },
            ]}
            onChange={setSize}
          />
          <Slider
            label="Which patch is looking"
            value={chosen}
            min={0}
            max={count - 1}
            step={1}
            digits={0}
            display={`${chosen + 1} of ${count}`}
            onChange={setAsk}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Tokens" value={String(count)} tone="b" />
          <Readout
            label="Pairs to compare"
            value={(count * count).toLocaleString("en-IN")}
            tone="a"
          />
        </>
      }
    />
  );
}

/* --------------------------------------------------------------- Making models smaller */

const REAL = (() => {
  const rng = seeded(9);
  return Array.from({ length: 40 }, () => rng.normal() * 0.5);
})();
/** Weights rounded to a few levels: how small a model can get before it hurts. */
export function QuantizationLab() {
  const [bits, setBits] = useState(4);
  const [outlier, setOutlier] = useState(false);
  const weights = outlier ? [...REAL.slice(0, 39), 3.4] : REAL;
  const max = Math.max(...weights.map(Math.abs));
  const levels = 2 ** (bits - 1) - 1 || 1;
  const step = max / levels;
  const round = weights.map((w) => clamp(Math.round(w / step), -levels, levels) * step);
  const miss = Math.sqrt(
    weights.reduce((s, w, i) => s + (w - at(round, i)) ** 2, 0) / weights.length,
  );
  const p = plot([-Math.max(1.8, max), Math.max(1.8, max)], [0, 1], { w: 440, h: 170, pad: 20 });
  const player = usePlayer(2, 900);
  const moved = player.step === 1;
  const ticks =
    levels <= 40 ? Array.from({ length: levels * 2 + 1 }, (_, i) => (i - levels) * step) : [];
  return (
    <Machine
      stage={
        <Canvas
          w={440}
          h={170}
          label={`${bits} bits give ${levels * 2 + 1} levels. Average rounding miss ${fmt(miss, 4)}`}
        >
          {ticks.map((t) => (
            <line
              key={t}
              x1={p.sx(t)}
              x2={p.sx(t)}
              y1={24}
              y2={138}
              stroke={INK.a}
              strokeOpacity={0.45}
            />
          ))}
          <line x1={20} x2={420} y1={138} y2={138} stroke={INK.strong} />
          {weights.map((w, i) => (
            <Dot
              key={i}
              tale={{
                title: `Weight ${i + 1}.`,
                values: `${fmt(w, 4)} is stored as ${Math.round(w / step)} × ${fmt(step, 4)} = ${fmt(at(round, i), 4)}`,
                means: `Rounding costs ${fmt(Math.abs(w - at(round, i)), 4)}. It can never be more than half a step, ${fmt(step / 2, 4)}.`,
              }}
              cx={p.sx(moved ? at(round, i) : w)}
              cy={128 - ((i * 37) % 96)}
              r={4.5}
              fill={INK.b}
              stroke={INK.canvas}
              className="lab-move"
            />
          ))}
          <text x={220} y={158} fontSize="10.5" textAnchor="middle" fill={INK.muted}>
            weight value (each line is a level we may store)
          </text>
        </Canvas>
      }
      player={player}
      say={
        moved ? (
          <>
            Every weight snapped to its nearest level.{" "}
            {outlier && bits < 8
              ? "One huge weight stretched the levels apart, so all the others got rounded badly."
              : bits <= 3
                ? "So few levels that different weights became the same."
                : "At this size most weights barely moved."}
          </>
        ) : (
          <>
            40 weights stored exactly. Full precision spends 32 bits on each one. Press Play to
            round them.
          </>
        )
      }
      controls={
        <>
          <Slider
            label="Bits per weight"
            value={bits}
            min={2}
            max={8}
            step={1}
            digits={0}
            onChange={setBits}
          />
          <Choice
            label="Weights"
            value={outlier ? "outlier" : "normal"}
            options={[
              { id: "normal", label: "Ordinary weights" },
              { id: "outlier", label: "Add one huge weight" },
            ]}
            onChange={(v) => setOutlier(v === "outlier")}
          />
        </>
      }
      readouts={
        <>
          <Readout label="A 7B model needs" value={`${fmt((7 * bits) / 8, 1)} GB`} tone="c" />
          <Readout label="Average miss" value={fmt(miss, 4)} tone="a" />
        </>
      }
    />
  );
}

/** Fine-tuning by adding two thin matrices beside a frozen big one. */
export function LoraLab() {
  const [rank, setRank] = useState(8);
  const [size, setSize] = useState(4096);
  const player = usePlayer(4, 1400);
  const s = player.step;
  const full = size * size;
  const small = 2 * size * rank;
  const thin = clamp(4 + rank * 0.75, 5, 52);
  return (
    <Machine
      stage={
        <Canvas
          w={460}
          h={210}
          label={`Training ${small.toLocaleString("en-IN")} numbers instead of ${full.toLocaleString("en-IN")}`}
        >
          <rect
            x={16}
            y={24}
            width={150}
            height={150}
            rx={8}
            fill={INK.b}
            fillOpacity={0.14}
            stroke={INK.b}
            strokeWidth={1.75}
          />
          {s >= 1 && (
            <g transform="translate(91,96)" className="lab-move">
              <rect x={-13} y={-4} width={26} height={20} rx={4} fill={INK.b} />
              <path d="M-7,-4v-5a7,7 0 0 1 14,0v5" fill="none" stroke={INK.b} strokeWidth={3.5} />
            </g>
          )}
          <text x={91} y={192} textAnchor="middle" fontSize="10.5" fill={INK.muted}>
            W, {size} × {size}
            {s >= 1 ? ", frozen" : ""}
          </text>
          <g opacity={s >= 2 ? 1 : 0.1} className="lab-move">
            <text x={188} y={106} textAnchor="middle" fontSize="22" fill={INK.ink}>
              +
            </text>
            <rect
              x={212}
              y={24}
              width={thin}
              height={150}
              rx={5}
              fill={INK.a}
              fillOpacity={0.35}
              stroke={INK.a}
              strokeWidth={1.75}
              className="lab-move"
            />
            <text x={212 + thin / 2} y={192} textAnchor="middle" fontSize="10.5" fill={INK.muted}>
              B
            </text>
            <text x={280} y={106} textAnchor="middle" fontSize="18" fill={INK.ink}>
              ×
            </text>
            <rect
              x={294}
              y={99 - thin / 2}
              width={150}
              height={thin}
              rx={5}
              fill={INK.a}
              fillOpacity={0.35}
              stroke={INK.a}
              strokeWidth={1.75}
              className="lab-move"
            />
            <text x={369} y={192} textAnchor="middle" fontSize="10.5" fill={INK.muted}>
              A, {rank} rows tall
            </text>
          </g>
        </Canvas>
      }
      player={player}
      say={
        [
          <>
            One layer of a big model: a table of {full.toLocaleString("en-IN")} numbers. Tuning all
            of them needs a lot of memory.
          </>,
          <>LoRA freezes the table. Not one of the original numbers will change.</>,
          <>
            Beside it go two thin tables. Multiplied together they make a change the same size as W,
            but it's built from only {rank} patterns.
          </>,
          <>
            Only the thin tables learn: {fmt((small / full) * 100, 2)}% of the numbers. Remove them
            and you have the original model back.
          </>,
        ][s]
      }
      controls={
        <>
          <Slider
            label="Rank (how many patterns)"
            value={rank}
            min={1}
            max={64}
            step={1}
            digits={0}
            onChange={setRank}
          />
          <Slider
            label="Layer width"
            value={size}
            min={512}
            max={8192}
            step={512}
            digits={0}
            onChange={setSize}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Numbers trained" value={small.toLocaleString("en-IN")} tone="a" />
          <Readout label="Share of the layer" value={`${fmt((small / full) * 100, 2)}%`} tone="c" />
        </>
      }
    />
  );
}

const PAIRS = [
  {
    ask: "My order is late. What now?",
    good: "Sorry about the wait. It should arrive by 6 pm. Want me to call the rider?",
    bad: "Orders get late sometimes.",
  },
  {
    ask: "Explain a loop to a child.",
    good: "It's like brushing each tooth: the same move, again, until none are left.",
    bad: "A loop is a control flow construct over an iterable.",
  },
  {
    ask: "Is this medicine safe for my baby?",
    good: "I can't be sure from here. Please ask your doctor or pharmacist before giving it.",
    bad: "Yes, it's fine.",
  },
] as const;
/** Two answers, one chosen by people: how a model learns what they prefer. */
export function PreferencesLab() {
  const [pair, setPair] = useState<"0" | "1" | "2">("0");
  const [beta, setBeta] = useState(1);
  const player = usePlayer(16, 420);
  const item = PAIRS[Number(pair)] ?? PAIRS[0];
  const start = [-0.4, 0.5, 0.9][Number(pair)] ?? 0;
  let margin = -start;
  for (let i = 0; i < player.step; i++) margin += 0.55 * beta * (1 - sigmoid(beta * margin));
  const p = sigmoid(margin);
  const loss = -Math.log(sigmoid(beta * margin));
  const card = (y: number, text: string, good: boolean, share: number) => (
    <g transform={`translate(12,${y})`}>
      <rect
        width={436}
        height={64}
        rx={12}
        fill={good ? INK.c : INK.a}
        fillOpacity={0.09}
        stroke={good ? INK.c : INK.a}
        strokeWidth={1.5}
      />
      <foreignObject x={12} y={7} width={330} height={52}>
        <p style={{ fontSize: 12, lineHeight: 1.35, color: INK.ink, margin: 0 }}>{text}</p>
      </foreignObject>
      <rect x={352} y={36} width={74} height={9} rx={4.5} fill={INK.line} />
      <rect
        x={352}
        y={36}
        width={74 * share}
        height={9}
        rx={4.5}
        fill={good ? INK.c : INK.a}
        className="lab-bar"
      />
      <text
        x={426}
        y={27}
        textAnchor="end"
        fontSize="14"
        fontWeight="600"
        fontFamily={mono}
        fill={INK.ink}
      >
        {Math.round(share * 100)}%
      </text>
    </g>
  );
  return (
    <Machine
      stage={
        <Canvas
          w={460}
          h={196}
          label={`The chosen answer has a ${Math.round(p * 100)}% chance against the rejected one`}
        >
          <text x={14} y={20} fontSize="12.5" fontWeight="600" fill={INK.ink}>
            “{item.ask}”
          </text>
          {card(34, item.good, true, p)}
          {card(110, item.bad, false, 1 - p)}
          <text x={230} y={190} textAnchor="middle" fontSize="10.5" fill={INK.muted}>
            Green was chosen by people. The bars show which one the model would rather write.
          </text>
        </Canvas>
      }
      player={player}
      say={
        player.step === 0 ? (
          <>
            {p < 0.5
              ? "Before training, the model prefers the answer people rejected."
              : "Before training, the model has only a mild preference."}{" "}
            Nobody writes a rule. We only show which answer people chose.
          </>
        ) : p > 0.95 ? (
          <>
            The model now strongly prefers the chosen answer, so the loss is small and it hardly
            changes any more.
          </>
        ) : (
          <>
            Round {player.step}: raise the chosen answer, lower the rejected one. The surer the
            model already is, the smaller the push.
          </>
        )
      }
      controls={
        <>
          <Choice
            label="Example"
            value={pair}
            options={[
              { id: "0", label: "Late order" },
              { id: "1", label: "For a child" },
              { id: "2", label: "Medicine" },
            ]}
            onChange={(v) => {
              setPair(v);
              player.go(0);
            }}
          />
          <Slider
            label="How hard to push (β)"
            value={beta}
            min={0.2}
            max={2}
            step={0.1}
            digits={1}
            onChange={setBeta}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Loss" value={fmt(loss, 3)} tone="a" />
          <Readout label="Prefers chosen by" value={fmt(margin)} tone="c" />
        </>
      }
    />
  );
}

const TOKENS = [
  { text: "def", w: [3.1, 0.2, 0.3, 0.4, 0.1, 0.3] },
  { text: "नमस्ते", w: [0.1, 3.0, 0.4, 0.3, 0.6, 0.2] },
  { text: "∫", w: [0.5, 0.1, 3.3, 0.2, 0.3, 1.2] },
  { text: "chai", w: [0.1, 1.7, 0.2, 1.9, 0.6, 0.2] },
  { text: "return", w: [2.8, 0.1, 0.6, 0.3, 0.2, 0.4] },
  { text: "court", w: [0.1, 0.3, 0.2, 0.6, 3.0, 0.3] },
  { text: "gravity", w: [0.2, 0.2, 1.8, 0.5, 0.2, 2.6] },
  { text: "biryani", w: [0.1, 1.2, 0.1, 2.9, 0.3, 0.2] },
];
/** A router sends each token to a few specialists; the rest stay asleep. */
export function MixtureOfExpertsLab() {
  const [k, setK] = useState(2);
  const player = usePlayer(TOKENS.length, 1100);
  const token = TOKENS[player.step] ?? { text: "", w: [0, 0, 0, 0, 0, 0] };
  const e = token.w.map(Math.exp);
  const total = e.reduce((a, b) => a + b, 0);
  const share = e.map((v) => v / total);
  const picked = share
    .map((v, i) => [v, i] as const)
    .sort((a, b) => b[0] - a[0])
    .slice(0, k)
    .map(([, i]) => i);
  const load = Array<number>(6).fill(0);
  for (let i = 0; i <= player.step; i++) {
    const t = TOKENS[i]?.w ?? [];
    t.map((v, j) => [v, j] as const)
      .sort((a, b) => b[0] - a[0])
      .slice(0, k)
      .forEach(([, j]) => {
        load[j] = at(load, j) + 1;
      });
  }
  return (
    <Machine
      stepName="token"
      stage={
        <Canvas
          w={460}
          h={226}
          label={`Token ${token.text} goes to experts ${picked.map((i) => i + 1).join(" and ")}`}
        >
          <rect
            x={14}
            y={88}
            width={84}
            height={46}
            rx={12}
            fill={INK.a}
            fillOpacity={0.14}
            stroke={INK.a}
            strokeWidth={2}
          />
          <text x={56} y={116} textAnchor="middle" fontSize="14" fontWeight="600" fill={INK.ink}>
            {token.text}
          </text>
          <circle cx={150} cy={111} r={24} fill={INK.canvas} stroke={INK.ink} strokeWidth={1.75} />
          <text x={150} y={115} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={INK.ink}>
            router
          </text>
          <line x1={98} x2={126} y1={111} y2={111} stroke={INK.a} strokeWidth={2.5} />
          {share.map((v, i) => {
            const y = 24 + i * 34;
            const on = picked.includes(i);
            return (
              <g key={i} className="lab-move">
                <path
                  d={`M174,111C216,111 216,${y} 252,${y}`}
                  fill="none"
                  stroke={on ? INK.a : INK.strong}
                  strokeWidth={on ? 1.5 + v * 6 : 1}
                  strokeOpacity={on ? 1 : 0.4}
                  strokeDasharray={on ? "" : "3 4"}
                />
                <rect
                  x={252}
                  y={y - 14}
                  width={112}
                  height={28}
                  rx={8}
                  fill={on ? INK.c : INK.canvas}
                  fillOpacity={on ? 0.2 : 1}
                  stroke={on ? INK.c : INK.strong}
                  strokeWidth={on ? 2 : 1}
                />
                <text
                  x={262}
                  y={y + 4}
                  fontSize="11.5"
                  fontWeight={on ? 600 : 400}
                  fill={on ? INK.ink : INK.muted}
                >
                  Expert {i + 1}
                </text>
                <text
                  x={356}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fontFamily={mono}
                  fill={on ? INK.ink : INK.muted}
                >
                  {Math.round(v * 100)}%
                </text>
                {Array.from({ length: at(load, i) }, (_, n) => (
                  <circle key={n} cx={376 + n * 10} cy={y} r={3.5} fill={INK.b} />
                ))}
              </g>
            );
          })}
        </Canvas>
      }
      player={player}
      say={
        <>
          “{token.text}” goes to expert{picked.length > 1 ? "s" : ""}{" "}
          {picked.map((i) => i + 1).join(" and ")}. The other {6 - k} do no work for this token, so
          it costs {Math.round((k / 6) * 100)}% of a model that uses them all.
        </>
      }
      controls={
        <>
          <Slider
            label="Experts used per token"
            value={k}
            min={1}
            max={6}
            step={1}
            digits={0}
            onChange={setK}
          />
          <p className="text-[0.78rem] text-muted">
            Blue dots count how many tokens each expert has handled. A good router keeps them
            balanced.
          </p>
        </>
      }
      readouts={
        <>
          <Readout label="Knowledge held" value="6 experts" tone="b" />
          <Readout label="Work per token" value={`${k} of 6`} tone="a" />
        </>
      }
    />
  );
}
