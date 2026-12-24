import { useMemo, useState } from "react";
import { Arrow, Axes, Canvas, Dot, LabBody, Readout, Slider, labButton } from "./kit";
import { INK, fmt, plot } from "./math";

/** Two vectors and their sum, drawn tip to tail. */
export function VectorsLab() {
  const [a, setA] = useState<[number, number]>([2, 1]);
  const [b, setB] = useState<[number, number]>([-1, 2]);
  const p = plot([-4, 4], [-4, 4], { w: 300, h: 300 });
  const s: [number, number] = [a[0] + b[0], a[1] + b[1]];
  const at = (v: [number, number]): [number, number] => [p.sx(v[0]), p.sy(v[1])];
  return (
    <LabBody
      canvas={
        <Canvas
          w={300}
          h={300}
          label={`a = (${fmt(a[0], 1)}, ${fmt(a[1], 1)}), b = (${fmt(b[0], 1)}, ${fmt(b[1], 1)}), a + b = (${fmt(s[0], 1)}, ${fmt(s[1], 1)})`}
        >
          <Axes p={p} ticks={8} />
          <path
            d={`M${at([0, 0])}L${at(a)}L${at(s)}L${at(b)}Z`}
            fill={INK.d}
            fillOpacity={0.08}
            stroke={INK.strong}
            strokeDasharray="3 3"
          />
          <Arrow from={at([0, 0])} to={at(s)} color={INK.c} label="a+b" />
          <Arrow from={at([0, 0])} to={at(a)} color={INK.a} label="a" />
          <Arrow from={at([0, 0])} to={at(b)} color={INK.b} label="b" />
        </Canvas>
      }
      controls={
        <>
          <Slider
            label="a, x"
            value={a[0]}
            min={-3}
            max={3}
            step={0.1}
            digits={1}
            onChange={(v) => setA([v, a[1]])}
          />
          <Slider
            label="a, y"
            value={a[1]}
            min={-3}
            max={3}
            step={0.1}
            digits={1}
            onChange={(v) => setA([a[0], v])}
          />
          <Slider
            label="b, x"
            value={b[0]}
            min={-3}
            max={3}
            step={0.1}
            digits={1}
            onChange={(v) => setB([v, b[1]])}
          />
          <Slider
            label="b, y"
            value={b[1]}
            min={-3}
            max={3}
            step={0.1}
            digits={1}
            onChange={(v) => setB([b[0], v])}
          />
        </>
      }
      readouts={
        <>
          <Readout label="‖a‖" value={fmt(Math.hypot(...a))} tone="a" />
          <Readout label="‖b‖" value={fmt(Math.hypot(...b))} tone="b" />
          <Readout label="a + b" value={`(${fmt(s[0], 1)}, ${fmt(s[1], 1)})`} tone="c" />
          <Readout label="‖a + b‖" value={fmt(Math.hypot(...s))} tone="c" />
        </>
      }
    />
  );
}

/** A 2×2 matrix bends the grid: the unit square becomes a parallelogram of area |det|. */
export function MatrixTransformLab() {
  const [m, setM] = useState({ a: 1, b: 0.5, c: 0, d: 1 });
  const p = plot([-3, 3], [-3, 3], { w: 300, h: 300 });
  const apply = (x: number, y: number): [number, number] => [
    p.sx(m.a * x + m.b * y),
    p.sy(m.c * x + m.d * y),
  ];
  const det = m.a * m.d - m.b * m.c;
  const lines = [];
  for (let k = -3; k <= 3; k++) {
    lines.push(
      <path
        key={`v${k}`}
        d={`M${apply(k, -3)}L${apply(k, 3)}`}
        stroke={INK.b}
        strokeOpacity={0.3}
      />,
    );
    lines.push(
      <path
        key={`h${k}`}
        d={`M${apply(-3, k)}L${apply(3, k)}`}
        stroke={INK.b}
        strokeOpacity={0.3}
      />,
    );
  }
  const presets: { label: string; m: typeof m }[] = [
    { label: "Identity", m: { a: 1, b: 0, c: 0, d: 1 } },
    { label: "Rotate 45°", m: { a: 0.71, b: -0.71, c: 0.71, d: 0.71 } },
    { label: "Shear", m: { a: 1, b: 1, c: 0, d: 1 } },
    { label: "Squash", m: { a: 1.5, b: 0, c: 0, d: 0.5 } },
    { label: "Flatten", m: { a: 1, b: 2, c: 0.5, d: 1 } },
  ];
  return (
    <LabBody
      canvas={
        <Canvas
          w={300}
          h={300}
          label={`Matrix [[${fmt(m.a)}, ${fmt(m.b)}], [${fmt(m.c)}, ${fmt(m.d)}]], determinant ${fmt(det)}`}
        >
          <Axes p={p} ticks={6} />
          <g>{lines}</g>
          <path
            d={`M${apply(0, 0)}L${apply(1, 0)}L${apply(1, 1)}L${apply(0, 1)}Z`}
            fill={det < 0 ? INK.d : INK.a}
            fillOpacity={0.18}
          />
          <Arrow from={apply(0, 0)} to={apply(1, 0)} color={INK.a} label="î" />
          <Arrow from={apply(0, 0)} to={apply(0, 1)} color={INK.c} label="ĵ" />
        </Canvas>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="a" value={m.a} min={-2} max={2} onChange={(a) => setM({ ...m, a })} />
            <Slider label="b" value={m.b} min={-2} max={2} onChange={(b) => setM({ ...m, b })} />
            <Slider label="c" value={m.c} min={-2} max={2} onChange={(c) => setM({ ...m, c })} />
            <Slider label="d" value={m.d} min={-2} max={2} onChange={(d) => setM({ ...m, d })} />
          </div>
          <div className="flex flex-wrap gap-1">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className={labButton}
                onClick={() => setM(preset.m)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </>
      }
      readouts={
        <>
          <Readout label="det = ad − bc" value={fmt(det)} tone={det < 0 ? "d" : "a"} />
          <Readout
            label="What happens"
            value={Math.abs(det) < 0.02 ? "Flattened" : det < 0 ? "Flipped" : "Kept"}
          />
        </>
      }
    />
  );
}

/** The dot product as "how much of b lies along a": a shadow. */
export function DotProductLab() {
  const [angle, setAngle] = useState(50);
  const [la, setLa] = useState(2.5);
  const [lb, setLb] = useState(2);
  const p = plot([-3.2, 3.2], [-3.2, 3.2], { w: 300, h: 300 });
  const a: [number, number] = [la, 0];
  const rad = (angle * Math.PI) / 180;
  const b: [number, number] = [lb * Math.cos(rad), lb * Math.sin(rad)];
  const dot = a[0] * b[0] + a[1] * b[1];
  const proj = dot / la;
  const at = (v: [number, number]): [number, number] => [p.sx(v[0]), p.sy(v[1])];
  return (
    <LabBody
      canvas={
        <Canvas w={300} h={300} label={`Angle ${angle} degrees, a·b = ${fmt(dot)}`}>
          <Axes p={p} ticks={6} />
          <line
            x1={at(b)[0]}
            y1={at(b)[1]}
            x2={p.sx(proj)}
            y2={p.sy(0)}
            stroke={INK.muted}
            strokeDasharray="3 3"
          />
          <line
            x1={p.sx(0)}
            y1={p.sy(0) + 0.5}
            x2={p.sx(proj)}
            y2={p.sy(0) + 0.5}
            stroke={dot < 0 ? INK.d : INK.c}
            strokeWidth={6}
            strokeOpacity={0.55}
            strokeLinecap="round"
          />
          <Arrow from={at([0, 0])} to={at(a)} color={INK.a} label="a" />
          <Arrow from={at([0, 0])} to={at(b)} color={INK.b} label="b" />
        </Canvas>
      }
      controls={
        <>
          <Slider
            label="Angle between them"
            value={angle}
            min={0}
            max={180}
            step={1}
            digits={0}
            suffix="°"
            onChange={setAngle}
          />
          <Slider label="‖a‖" value={la} min={0.5} max={3} onChange={setLa} />
          <Slider label="‖b‖" value={lb} min={0.5} max={3} onChange={setLb} />
        </>
      }
      readouts={
        <>
          <Readout label="a · b" value={fmt(dot)} tone={dot < 0 ? "d" : "c"} />
          <Readout label="cos θ" value={fmt(Math.cos(rad))} />
          <Readout label="Shadow of b on a" value={fmt(proj)} />
          <Readout
            label="Sign"
            value={Math.abs(dot) < 0.02 ? "Perpendicular" : dot > 0 ? "Same way" : "Opposed"}
          />
        </>
      }
    />
  );
}

const curves = {
  cubic: { f: (x: number) => x ** 3 / 3 - x, d: (x: number) => x * x - 1, name: "x³/3 − x" },
  sine: {
    f: (x: number) => Math.sin(x * 1.5),
    d: (x: number) => 1.5 * Math.cos(x * 1.5),
    name: "sin 1.5x",
  },
} as const;

/** A secant line closes in on the tangent as h shrinks: that limit is the derivative. */
export function DerivativeLab() {
  const [x0, setX0] = useState(0.6);
  const [h, setH] = useState(1.2);
  const [kind, setKind] = useState<keyof typeof curves>("cubic");
  const { f, d } = curves[kind];
  const p = plot([-2.5, 2.5], [-2, 2]);
  const xs = Array.from({ length: 121 }, (_, i) => -2.5 + (5 * i) / 120);
  const secant = (f(x0 + h) - f(x0)) / h;
  const line = (slope: number) =>
    p.path([
      [-2.5, f(x0) + slope * (-2.5 - x0)],
      [2.5, f(x0) + slope * (2.5 - x0)],
    ]);
  return (
    <LabBody
      canvas={
        <Canvas
          label={`f(x) = ${curves[kind].name}; at x = ${fmt(x0)} the secant slope is ${fmt(secant)}, the true slope ${fmt(d(x0))}`}
        >
          <Axes p={p} />
          <path d={p.path(xs.map((x) => [x, f(x)]))} fill="none" stroke={INK.ink} strokeWidth={2} />
          <path
            d={line(d(x0))}
            stroke={INK.c}
            strokeWidth={1.5}
            strokeDasharray="5 4"
            fill="none"
          />
          <path d={line(secant)} stroke={INK.a} strokeWidth={2} fill="none" />
          <circle cx={p.sx(x0)} cy={p.sy(f(x0))} r={4.5} fill={INK.a} />
          <circle
            cx={p.sx(x0 + h)}
            cy={p.sy(f(x0 + h))}
            r={4}
            fill={INK.canvas}
            stroke={INK.a}
            strokeWidth={2}
          />
        </Canvas>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1">
            {(Object.keys(curves) as (keyof typeof curves)[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={kind === id}
                className={`${labButton} aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas`}
                onClick={() => setKind(id)}
              >
                {curves[id].name}
              </button>
            ))}
          </div>
          <Slider label="Point x" value={x0} min={-2} max={2} onChange={setX0} />
          <Slider label="Step h" value={h} min={0.01} max={1.5} onChange={setH} />
        </>
      }
      readouts={
        <>
          <Readout label="Secant slope" value={fmt(secant, 3)} tone="a" />
          <Readout label="Derivative f′(x)" value={fmt(d(x0), 3)} tone="c" />
          <Readout label="Gap" value={fmt(Math.abs(secant - d(x0)), 3)} />
          <Readout label="h" value={fmt(h, 2)} />
        </>
      }
    />
  );
}

const loss = (x: number) => 0.08 * x ** 4 - 0.6 * x * x + 0.25 * x + 2;
const grad = (x: number) => 0.32 * x ** 3 - 1.2 * x + 0.25;

/** Steps downhill on a bumpy loss: too small crawls, too big bounces or flies off. */
export function GradientDescentLab() {
  const [rate, setRate] = useState(0.3);
  const [start, setStart] = useState(3.2);
  const [steps, setSteps] = useState(12);
  const p = plot([-3.8, 3.8], [0, 5]);
  const path = useMemo(() => {
    const out: number[] = [start];
    let x = start;
    for (let i = 0; i < steps; i++) {
      x = x - rate * grad(x);
      if (!Number.isFinite(x) || Math.abs(x) > 50) break;
      out.push(x);
    }
    return out;
  }, [rate, start, steps]);
  const last = path[path.length - 1] ?? start;
  const diverged = path.length < steps + 1 || Math.abs(last) > 3.8;
  const xs = Array.from({ length: 121 }, (_, i) => -3.8 + (7.6 * i) / 120);
  return (
    <LabBody
      canvas={
        <Canvas
          label={`Gradient descent with rate ${fmt(rate)} from ${fmt(start)}: after ${path.length - 1} steps x = ${fmt(last)}`}
        >
          <Axes p={p} />
          <path
            d={p.path(xs.map((x) => [x, loss(x)]))}
            fill="none"
            stroke={INK.ink}
            strokeWidth={2}
          />
          <path
            d={p.path(path.filter((x) => Math.abs(x) <= 3.8).map((x) => [x, loss(x)]))}
            fill="none"
            stroke={INK.a}
            strokeWidth={1.25}
            strokeOpacity={0.7}
          />
          {path
            .filter((x) => Math.abs(x) <= 3.8)
            .map((x, i) => (
              <Dot
                key={i}
                tale={{
                  title: i === 0 ? "The start." : `After step ${i}.`,
                  values: `x = ${fmt(x)}, loss ${fmt(loss(x))}, slope ${fmt(grad(x))}`,
                  means: `The next step is −${fmt(rate)} × ${fmt(grad(x))} = ${fmt(-rate * grad(x))}. ${Math.abs(grad(x)) < 0.05 ? "The ground is almost flat, so it hardly moves." : `The slope is ${grad(x) > 0 ? "uphill to the right, so it goes left" : "downhill to the right, so it goes right"}.`}`,
                }}
                cx={p.sx(x)}
                cy={p.sy(loss(x))}
                r={i === 0 ? 5 : 3.5}
                fill={i === 0 ? INK.b : INK.a}
                fillOpacity={0.35 + (0.65 * i) / path.length}
              />
            ))}
        </Canvas>
      }
      controls={
        <>
          <Slider label="Learning rate" value={rate} min={0.01} max={1.6} onChange={setRate} />
          <Slider
            label="Start at x"
            value={start}
            min={-3.5}
            max={3.5}
            step={0.1}
            digits={1}
            onChange={setStart}
          />
          <Slider
            label="Steps"
            value={steps}
            min={1}
            max={40}
            step={1}
            digits={0}
            onChange={setSteps}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Ends at x" value={diverged ? "Off the chart" : fmt(last)} tone="a" />
          <Readout label="Loss there" value={diverged ? "—" : fmt(loss(last), 3)} />
          <Readout label="Slope there" value={diverged ? "—" : fmt(grad(last), 3)} />
          <Readout
            label="Verdict"
            value={diverged ? "Diverged" : Math.abs(grad(last)) < 0.01 ? "Settled" : "Still moving"}
            tone={diverged ? "d" : "c"}
          />
        </>
      }
    />
  );
}
