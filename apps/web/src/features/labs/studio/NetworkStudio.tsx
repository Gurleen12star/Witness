import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/motion";
import { Slider } from "../kit";
import { at, clamp, fmt } from "../math";
import { Board, type Tool } from "./Board";
import { CLASS, css, split, splitStrip } from "./colour";
import { LossLine } from "./LossLine";
import { forward, makeNet, pointSet, scoreOf, trainOnce, type Net, type Point } from "./maths";
import { pyLists, useShareCode } from "./share";
import { Bench, Group, Numbers, Pick, Press, Strip, ToolPicker } from "./parts";

const SETS = [
  { id: "moons", label: "Two moons" },
  { id: "rings", label: "A ring" },
  { id: "corners", label: "Opposite corners" },
  { id: "two", label: "Two clouds" },
  { id: "empty", label: "Empty" },
] as const;
type SetId = (typeof SETS)[number]["id"];

/** A small network that really trains here, with what every neuron has learned to see. */
export function NetworkStudio() {
  const still = useReducedMotion();
  const [set, setSet] = useState<SetId>("moons");
  const [points, setPoints] = useState<Point[]>(() => pointSet("moons", 70));
  const [tool, setTool] = useState<Tool>("add");
  const [pen, setPen] = useState(0);
  const [width, setWidth] = useState(5);
  const [layers, setLayers] = useState(2);
  const [rate, setRate] = useState(0.8);
  const [seed, setSeed] = useState(7);
  const fresh = () => ({
    net: makeNet(new Array<number>(layers).fill(width), seed),
    round: 0,
    losses: [] as number[],
  });
  const [state, setState] = useState(fresh);
  const [running, setRunning] = useState(false);
  const live = useRef({ points, rate });
  useEffect(() => {
    live.current = { points, rate };
  });

  const restart = (w = width, l = layers, s = seed) => {
    setState({ net: makeNet(new Array<number>(l).fill(w), s), round: 0, losses: [] });
    setRunning(false);
  };
  const train = (rounds: number) =>
    setState((current) => {
      let net: Net = current.net;
      let loss = 0;
      for (let i = 0; i < rounds; i++)
        ({ net, loss } = trainOnce(net, live.current.points, live.current.rate));
      return {
        net,
        round: current.round + rounds,
        losses: [...current.losses, loss].slice(-240),
      };
    });
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => train(still ? 40 : 8), still ? 700 : 60);
    return () => window.clearInterval(timer);
  }, [running, still]);

  const { net, round, losses } = state;
  const ask = useMemo(
    () => (x: number, y: number) => at(forward(net, x, y).at(-1) ?? [], 0),
    [net],
  );
  const kinds = new Set(points.map((p) => p.label)).size;
  const score = scoreOf(points, ask);

  useShareCode(
    `import numpy as np

# your points from the board: 0 is blue, 1 is orange
${pyLists(points, ["x1", "x2"])}
label = [${points.map((p) => p.label).join(", ")}]
X = (np.column_stack([x1, x2]) - 5) / 5
y = np.array(label, float)[:, None]

rng = np.random.default_rng(${seed})
sizes = [2] + [${width}] * ${layers} + [1]
W = [rng.normal(0, 1 / np.sqrt(a), (a, b)) for a, b in zip(sizes, sizes[1:])]
B = [np.zeros(b) for b in sizes[1:]]
rate = ${rate}
for round_ in range(3001):
    h = [X]                                       # forwards
    for w, b in zip(W[:-1], B[:-1]):
        h.append(np.tanh(h[-1] @ w + b))
    p = 1 / (1 + np.exp(-(h[-1] @ W[-1] + B[-1])))
    blame = (p - y) / len(X)                      # backwards
    for i in range(len(W) - 1, -1, -1):
        dw, db = h[i].T @ blame, blame.sum(0)
        blame = (blame @ W[i].T) * (1 - h[i] ** 2)
        W[i] -= rate * 10 * dw; B[i] -= rate * 10 * db
    if round_ % 1000 == 0:
        loss = -np.mean(y * np.log(p + 1e-9) + (1 - y) * np.log(1 - p + 1e-9))
        print(f"round {round_:4}: loss {loss:.3f}, right {((p > 0.5) == y).mean():.0%}")
`,
  );

  return (
    <Bench
      tools={
        <>
          <Press strong disabled={kinds < 2} onClick={() => setRunning(!running)}>
            {running ? "Pause" : round ? "Keep training" : "Train"}
          </Press>
          <Press disabled={kinds < 2 || running} onClick={() => train(1)}>
            One round
          </Press>
          <Press onClick={() => restart()}>Forget everything</Press>
          <ToolPicker tool={tool} onTool={setTool} />
          <div role="group" aria-label="Which kind to add" className="flex gap-1.5">
            {["Blue", "Orange"].map((name, label) => (
              <Press key={name} on={pen === label} onClick={() => setPen(label)}>
                <span
                  aria-hidden="true"
                  className="size-3 rounded-full ring-2 ring-white"
                  style={{ background: CLASS[label] }}
                />
                {name}
              </Press>
            ))}
          </div>
          <Pick
            label="Points"
            value={set}
            options={SETS}
            onChange={(id) => {
              setSet(id);
              setPoints(id === "empty" ? [] : pointSet(id, 70));
              restart();
            }}
          />
        </>
      }
      stage={
        <Board
          points={points}
          onChange={setPoints}
          tool={tool}
          pen={pen}
          colour={(point) => CLASS[point.label] ?? CLASS[0]}
          tell={(point, i) => {
            const out = Math.min(1 - 1e-6, Math.max(1e-6, ask(point.x, point.y)));
            const loss = -Math.log(point.label ? out : 1 - out);
            return {
              title: `Point ${i + 1} is ${point.label ? "orange (1)" : "blue (0)"}.`,
              values: `(${fmt(point.x)}, ${fmt(point.y)}), the network says ${fmt(out)}`,
              means: `Above 0.5 means orange, so it's ${(out >= 0.5 ? 1 : 0) === point.label ? "right" : "wrong"}. Its loss is ${fmt(loss)}: ${loss < 0.1 ? "nearly nothing, so it hardly changes the weights any more." : loss > 0.69 ? "worse than a coin, so it pulls hard on the weights." : "better than a coin (0.69), and still pulling."}`,
            };
          }}
          label={`A network with ${layers} hidden layers after ${round} rounds of training.`}
          field={{ at: (x, y) => split(ask(x, y)), key: ask }}
        />
      }
      side={
        <>
          <Group title="Training">
            <Numbers
              rows={[
                {
                  label: "Loss",
                  value: losses.length ? fmt(losses.at(-1) ?? 0, 3) : "—",
                  main: true,
                },
                { label: "Rounds", value: round.toLocaleString("en-IN") },
                {
                  label: "Right answers",
                  value: points.length ? `${Math.round(score.accuracy * 100)}%` : "—",
                },
              ]}
            />
            {losses.length > 1 && <LossLine values={losses} step={losses.length - 1} />}
            <Slider
              label="Learning rate"
              value={rate}
              min={0.05}
              max={4}
              step={0.05}
              onChange={setRate}
            />
          </Group>
          <Group title="The network">
            <Slider
              label="Hidden layers"
              value={layers}
              min={1}
              max={3}
              step={1}
              digits={0}
              onChange={(value) => {
                setLayers(value);
                restart(width, value);
              }}
            />
            <Slider
              label="Neurons in each"
              value={width}
              min={1}
              max={8}
              step={1}
              digits={0}
              onChange={(value) => {
                setWidth(value);
                restart(value);
              }}
            />
            <Press
              onClick={() => {
                setSeed(seed + 1);
                restart(width, layers, seed + 1);
              }}
            >
              Other starting weights
            </Press>
            <Strip background={splitStrip} low="Surely blue" high="Surely orange" />
          </Group>
        </>
      }
      below={
        <section
          aria-label="Inside the network"
          className="min-w-0 rounded-2xl border border-line bg-canvas p-4"
        >
          <h3 className="text-[0.9375rem] font-semibold">Inside: what each neuron sees</h3>
          <p className="mt-0.5 mb-3 text-[0.8125rem] text-muted">
            Every square is the same board through one neuron&apos;s eyes. A thicker line is a
            larger weight; orange pushes up and blue pushes down.
          </p>
          <div
            role="group"
            aria-label="The network, drawn"
            className="overflow-x-auto"
            // Wider than a phone, so the keyboard has to reach it to scroll.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
          >
            <Inside net={net} />
          </div>
        </section>
      }
    />
  );
}

const CELL = 46;

/** The network drawn as itself: a small map in every neuron, a line for every weight. */
function Inside({ net }: { net: Net }) {
  const tallest = Math.max(...net.sizes);
  const width = net.sizes.length * 150 - 40;
  const height = tallest * (CELL + 14) + 8;
  const place = (layer: number, i: number) => ({
    x: layer * 150 + 8,
    y: height / 2 + (i - (at(net.sizes, layer) - 1) / 2) * (CELL + 14) - CELL / 2,
  });
  const most = Math.max(0.5, ...net.w.flat(2).map(Math.abs));
  return (
    <div className="relative mx-auto" style={{ width, height }}>
      <svg aria-hidden="true" className="absolute inset-0" width={width} height={height}>
        {net.w.flatMap((layer, l) =>
          layer.flatMap((row, i) =>
            row.map((weight, j) => {
              const a = place(l, j);
              const b = place(l + 1, i);
              const [x1, y1, x2, y2] = [a.x + CELL, a.y + CELL / 2, b.x, b.y + CELL / 2];
              return (
                <path
                  key={`${l}-${i}-${j}`}
                  d={`M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`}
                  fill="none"
                  stroke={weight > 0 ? CLASS[1] : CLASS[0]}
                  strokeWidth={0.5 + (Math.abs(weight) / most) * 5}
                  strokeOpacity={0.25 + (Math.abs(weight) / most) * 0.6}
                />
              );
            }),
          ),
        )}
      </svg>
      {net.sizes.flatMap((size, layer) =>
        Array.from({ length: size }, (_, i) => {
          const { x, y } = place(layer, i);
          return (
            <figure key={`${layer}-${i}`} className="absolute" style={{ left: x, top: y }}>
              <Eye net={net} layer={layer} index={i} />
              <figcaption className="sr-only">
                {layer === 0
                  ? `Input ${i ? "y" : "x"}`
                  : layer === net.sizes.length - 1
                    ? "The answer"
                    : `Layer ${layer}, neuron ${i + 1}`}
              </figcaption>
            </figure>
          );
        }),
      )}
    </div>
  );
}

function Eye({ net, layer, index }: { net: Net; layer: number; index: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const n = element.width;
    const last = layer === net.sizes.length - 1;
    for (let row = 0; row < n; row++)
      for (let col = 0; col < n; col++) {
        const value = at(
          forward(net, ((col + 0.5) / n) * 10, 10 - ((row + 0.5) / n) * 10)[layer] ?? [],
          index,
        );
        context.fillStyle = css(split(last ? value : clamp(value / 2 + 0.5, 0, 1)));
        context.fillRect(col, row, 1, 1);
      }
  }, [net, layer, index]);
  return (
    <canvas
      ref={canvas}
      width={15}
      height={15}
      aria-hidden="true"
      className="rounded-lg border-2 border-line-strong [image-rendering:auto]"
      style={{ width: CELL, height: CELL }}
    />
  );
}
