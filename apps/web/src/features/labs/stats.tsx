import { useMemo, useState } from "react";
import { Axes, Canvas, Dot, LabBody, Readout, Slider, labButton } from "./kit";
import { INK, fmt, normalCdf, normalPdf, plot, seeded, at } from "./math";

/** A bell curve: move it, widen it, and see how much falls within k standard deviations. */
export function DistributionLab() {
  const [mu, setMu] = useState(0);
  const [sigma, setSigma] = useState(1);
  const [k, setK] = useState(1);
  const p = plot([-6, 6], [0, 0.85]);
  const xs = Array.from({ length: 181 }, (_, i) => -6 + (12 * i) / 180);
  const lo = mu - k * sigma;
  const hi = mu + k * sigma;
  const band = xs.filter((x) => x >= lo && x <= hi);
  const inside = normalCdf(hi, mu, sigma) - normalCdf(lo, mu, sigma);
  const area =
    band.length > 1
      ? `M${p.sx(at(band, 0))},${p.sy(0)}` +
        band.map((x) => `L${p.sx(x)},${p.sy(normalPdf(x, mu, sigma))}`).join("") +
        `L${p.sx(at(band, band.length - 1))},${p.sy(0)}Z`
      : "";
  return (
    <LabBody
      canvas={
        <Canvas
          label={`Normal with mean ${fmt(mu)} and standard deviation ${fmt(sigma)}: ${fmt(inside * 100, 1)}% lies within ${fmt(k, 1)} standard deviations`}
        >
          <Axes p={p} ticks={6} />
          <path d={area} fill={INK.a} fillOpacity={0.22} />
          <path
            d={p.path(xs.map((x) => [x, normalPdf(x, mu, sigma)]))}
            fill="none"
            stroke={INK.a}
            strokeWidth={2}
          />
          <line
            x1={p.sx(mu)}
            x2={p.sx(mu)}
            y1={p.sy(0)}
            y2={p.sy(normalPdf(mu, mu, sigma))}
            stroke={INK.ink}
            strokeDasharray="3 3"
          />
        </Canvas>
      }
      controls={
        <>
          <Slider
            label="Mean μ"
            value={mu}
            min={-3}
            max={3}
            step={0.1}
            digits={1}
            onChange={setMu}
          />
          <Slider
            label="Standard deviation σ"
            value={sigma}
            min={0.5}
            max={2.5}
            onChange={setSigma}
          />
          <Slider
            label="Band: μ ± k·σ"
            value={k}
            min={0.1}
            max={3}
            step={0.1}
            digits={1}
            onChange={setK}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Share inside the band" value={`${fmt(inside * 100, 1)}%`} tone="a" />
          <Readout label="Outside" value={`${fmt((1 - inside) * 100, 1)}%`} />
          <Readout label="Band from" value={fmt(lo)} />
          <Readout label="Band to" value={fmt(hi)} />
        </>
      }
    />
  );
}

/** Averages of a lopsided distribution pile up into a bell, narrower as n grows. */
export function CentralLimitLab() {
  const [n, setN] = useState(5);
  const [seed, setSeed] = useState(7);
  const trials = 1500;
  const bins = 36;
  const { counts, mean, sd } = useMemo(() => {
    const rng = seeded(seed);
    const means: number[] = [];
    for (let t = 0; t < trials; t++) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += -Math.log(Math.max(rng.next(), 1e-12));
      means.push(sum / n);
    }
    const out = Array<number>(bins).fill(0);
    for (const m of means) {
      const b = Math.floor((m / 3) * bins);
      if (b >= 0 && b < bins) out[b] = at(out, b) + 1;
    }
    const avg = means.reduce((s, m) => s + m, 0) / trials;
    const spread = Math.sqrt(means.reduce((s, m) => s + (m - avg) ** 2, 0) / trials);
    return { counts: out, mean: avg, sd: spread };
  }, [n, seed]);
  const width = 3 / bins;
  const top = Math.max(
    ...counts.map((c) => c / trials / width),
    normalPdf(1, 1, 1 / Math.sqrt(n)),
    1,
  );
  const p = plot([0, 3], [0, top * 1.1]);
  const xs = Array.from({ length: 121 }, (_, i) => (3 * i) / 120);
  return (
    <LabBody
      canvas={
        <Canvas
          label={`${trials} averages of ${n} draws from a skewed distribution: mean ${fmt(mean)}, spread ${fmt(sd)}`}
        >
          <Axes p={p} ticks={6} grid={false} />
          {counts.map((count, i) => {
            const height = count / trials / width;
            return (
              <rect
                key={i}
                className="lab-bar"
                x={p.sx(i * width) + 1}
                y={p.sy(height)}
                width={Math.max(0, p.sx(width) - p.sx(0) - 2)}
                height={Math.max(0, p.sy(0) - p.sy(height))}
                rx={1.5}
                fill={INK.b}
                fillOpacity={0.55}
              />
            );
          })}
          <path
            d={p.path(xs.map((x) => [x, normalPdf(x, 1, 1 / Math.sqrt(n))]))}
            fill="none"
            stroke={INK.a}
            strokeWidth={2}
          />
        </Canvas>
      }
      controls={
        <>
          <Slider
            label="Draws per average n"
            value={n}
            min={1}
            max={60}
            step={1}
            digits={0}
            onChange={setN}
          />
          <button type="button" className={labButton} onClick={() => setSeed((s) => s + 1)}>
            Draw new samples
          </button>
          <p className="text-[0.8125rem] text-muted">
            Each draw comes from an exponential distribution, which leans hard to the left. The
            orange curve is the normal that theory predicts, with spread 1/√n.
          </p>
        </>
      }
      readouts={
        <>
          <Readout label="Mean of averages" value={fmt(mean, 3)} tone="b" />
          <Readout label="Their spread" value={fmt(sd, 3)} tone="b" />
          <Readout label="Theory: 1/√n" value={fmt(1 / Math.sqrt(n), 3)} tone="a" />
          <Readout label="Averages drawn" value={String(trials)} />
        </>
      }
    />
  );
}

/** A screening test on 1,000 people: how likely is a positive to be real? */
export function BayesLab() {
  const [prevalence, setPrevalence] = useState(2);
  const [sensitivity, setSensitivity] = useState(90);
  const [specificity, setSpecificity] = useState(95);
  const people = 1000;
  const sick = Math.round((people * prevalence) / 100);
  const truePos = Math.round((sick * sensitivity) / 100);
  const falsePos = Math.round(((people - sick) * (100 - specificity)) / 100);
  const posterior = truePos + falsePos ? truePos / (truePos + falsePos) : 0;
  const cols = 40;
  const size = 360 / cols;
  const cells = Array.from({ length: people }, (_, i) => {
    if (i < truePos) return INK.a;
    if (i < sick) return INK.d;
    if (i < sick + falsePos) return INK.b;
    return INK.line;
  });
  return (
    <LabBody
      canvas={
        <Canvas
          h={size * (people / cols)}
          label={`Of ${people} people, ${sick} are ill. ${truePos} test positive correctly and ${falsePos} falsely, so a positive is right ${fmt(posterior * 100, 0)}% of the time.`}
        >
          {cells.map((fill, i) => (
            <rect
              key={i}
              x={(i % cols) * size + 1}
              y={Math.floor(i / cols) * size + 1}
              width={size - 2}
              height={size - 2}
              rx={2}
              fill={fill}
              style={{ transition: "fill 200ms" }}
            />
          ))}
        </Canvas>
      }
      controls={
        <>
          <Slider
            label="How common the illness is"
            value={prevalence}
            min={0.1}
            max={30}
            step={0.1}
            digits={1}
            suffix="%"
            onChange={setPrevalence}
          />
          <Slider
            label="Sensitivity: ill → positive"
            value={sensitivity}
            min={50}
            max={100}
            step={1}
            digits={0}
            suffix="%"
            onChange={setSensitivity}
          />
          <Slider
            label="Specificity: well → negative"
            value={specificity}
            min={50}
            max={100}
            step={0.5}
            digits={1}
            suffix="%"
            onChange={setSpecificity}
          />
          <ul className="grid gap-1 text-[0.78rem] text-muted">
            <Legend color={INK.a} text="Ill, tests positive" />
            <Legend color={INK.d} text="Ill, missed" />
            <Legend color={INK.b} text="Well, false alarm" />
          </ul>
        </>
      }
      readouts={
        <>
          <Readout label="P(ill | positive)" value={`${fmt(posterior * 100, 1)}%`} tone="a" />
          <Readout label="Positives" value={String(truePos + falsePos)} />
          <Readout label="True positives" value={String(truePos)} tone="a" />
          <Readout label="False alarms" value={String(falsePos)} tone="b" />
        </>
      }
    />
  );
}

function Legend({ color, text }: { color: string; text: string }) {
  return (
    <li className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-sm"
        style={{ background: color }}
      />
      {text}
    </li>
  );
}

/** Points of our own: study hours against a test score, with noise. */
const FIT_DATA = (() => {
  const rng = seeded(11);
  return Array.from({ length: 18 }, (_, i) => {
    const x = 0.5 + (i * 9) / 17;
    return [x, 2 + 0.7 * x + rng.normal() * 0.8] as const;
  });
})();

/** Fit a line by hand, watch the squared errors, then let least squares do it. */
export function LinearFitLab() {
  const [w, setW] = useState(0.2);
  const [b, setB] = useState(4);
  const p = plot([0, 10], [0, 12]);
  const err = FIT_DATA.reduce((s, [x, y]) => s + (w * x + b - y) ** 2, 0) / FIT_DATA.length;
  const best = useMemo(() => {
    const n = FIT_DATA.length;
    const mx = FIT_DATA.reduce((s, [x]) => s + x, 0) / n;
    const my = FIT_DATA.reduce((s, [, y]) => s + y, 0) / n;
    const sxy = FIT_DATA.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0);
    const sxx = FIT_DATA.reduce((s, [x]) => s + (x - mx) ** 2, 0);
    const slope = sxy / sxx;
    return { w: slope, b: my - slope * mx };
  }, []);
  const bestErr =
    FIT_DATA.reduce((s, [x, y]) => s + (best.w * x + best.b - y) ** 2, 0) / FIT_DATA.length;
  return (
    <LabBody
      canvas={
        <Canvas label={`Line y = ${fmt(w)}x + ${fmt(b)} with mean squared error ${fmt(err)}`}>
          <Axes p={p} ticks={5} />
          {FIT_DATA.map(([x, y], i) => (
            <line
              key={`r${i}`}
              x1={p.sx(x)}
              x2={p.sx(x)}
              y1={p.sy(y)}
              y2={p.sy(w * x + b)}
              stroke={INK.d}
              strokeOpacity={0.6}
            />
          ))}
          <path
            d={p.path([
              [0, b],
              [10, w * 10 + b],
            ])}
            stroke={INK.a}
            strokeWidth={2.25}
          />
          {FIT_DATA.map(([x, y], i) => (
            <Dot
              key={i}
              tale={{
                title: `Point ${i + 1}.`,
                values: `x = ${fmt(x)}, truth y = ${fmt(y)}, guess ${fmt(w)}·${fmt(x)} + ${fmt(b)} = ${fmt(w * x + b)}`,
                means: `Residual ${fmt(y - w * x - b)}: the line is ${y > w * x + b ? "too low" : "too high"} here. Squared, it adds ${fmt((y - w * x - b) ** 2)} to the error.`,
              }}
              cx={p.sx(x)}
              cy={p.sy(y)}
              r={4}
              fill={INK.b}
              stroke={INK.canvas}
              strokeWidth={1.5}
            />
          ))}
        </Canvas>
      }
      controls={
        <>
          <Slider label="Slope w" value={w} min={-0.5} max={1.5} onChange={setW} />
          <Slider label="Intercept b" value={b} min={-2} max={8} step={0.05} onChange={setB} />
          <button
            type="button"
            className={labButton}
            onClick={() => {
              setW(Number(best.w.toFixed(2)));
              setB(Number(best.b.toFixed(2)));
            }}
          >
            Show the least squares line
          </button>
        </>
      }
      readouts={
        <>
          <Readout label="Your MSE" value={fmt(err, 3)} tone="a" />
          <Readout label="Best possible" value={fmt(bestErr, 3)} tone="c" />
          <Readout label="Best slope" value={fmt(best.w, 3)} />
          <Readout label="Best intercept" value={fmt(best.b, 3)} />
        </>
      }
    />
  );
}

/** A classifier's scores for two groups; a threshold trades catching for false alarms. */
export function ThresholdLab() {
  const [threshold, setThreshold] = useState(0.5);
  const [gap, setGap] = useState(1.6);
  const negMu = 0;
  const posMu = gap;
  const scale = (t: number) => -2.5 + t * (gap + 5);
  const cut = scale(threshold);
  const tpr = 1 - normalCdf(cut, posMu, 1);
  const fpr = 1 - normalCdf(cut, negMu, 1);
  const positives = 200;
  const negatives = 800;
  const tp = tpr * positives;
  const fp = fpr * negatives;
  const precision = tp + fp ? tp / (tp + fp) : 1;
  const p = plot([-2.5, gap + 2.5], [0, 0.45], { w: 360, h: 170, pad: 24 });
  const xs = Array.from({ length: 121 }, (_, i) => -2.5 + ((gap + 5) * i) / 120);
  const roc = plot([0, 1], [0, 1], { w: 150, h: 150, pad: 18 });
  const rocPoints = Array.from({ length: 61 }, (_, i) => {
    const c = -4 + ((gap + 8) * i) / 60;
    return [1 - normalCdf(c, negMu, 1), 1 - normalCdf(c, posMu, 1)] as [number, number];
  }).sort((u, v) => u[0] - v[0]);
  const auc = normalCdf(gap / Math.SQRT2);
  return (
    <LabBody
      canvas={
        <div className="grid gap-1">
          <Canvas
            w={360}
            h={170}
            label={`Threshold at ${fmt(cut)}: recall ${fmt(tpr * 100, 0)}%, precision ${fmt(precision * 100, 0)}%`}
          >
            <Axes p={p} ticks={4} grid={false} />
            <path
              d={p.path(xs.map((x) => [x, normalPdf(x, negMu, 1)]))}
              fill="none"
              stroke={INK.b}
              strokeWidth={2}
            />
            <path
              d={p.path(xs.map((x) => [x, normalPdf(x, posMu, 1)]))}
              fill="none"
              stroke={INK.a}
              strokeWidth={2}
            />
            <rect
              x={p.sx(cut)}
              y={p.pad}
              width={Math.max(0, p.w - p.pad - p.sx(cut))}
              height={p.h - p.pad * 2}
              fill={INK.a}
              fillOpacity={0.07}
            />
            <line
              x1={p.sx(cut)}
              x2={p.sx(cut)}
              y1={p.pad - 6}
              y2={p.h - p.pad}
              stroke={INK.ink}
              strokeWidth={1.5}
            />
            <text x={p.sx(cut) + 4} y={p.pad} fontSize="10" fill={INK.ink}>
              predict positive →
            </text>
          </Canvas>
          <div className="flex items-center gap-3">
            <Canvas w={150} h={150} label={`ROC curve, area ${fmt(auc)}`}>
              <Axes p={roc} ticks={2} grid={false} />
              <path
                d={roc.path([
                  [0, 0],
                  [1, 1],
                ])}
                stroke={INK.line}
                strokeDasharray="3 3"
              />
              <path d={roc.path(rocPoints)} fill="none" stroke={INK.c} strokeWidth={2} />
              <Dot
                tale={{
                  title: "Your threshold.",
                  values: `false positive rate ${fmt(fpr)}, recall ${fmt(tpr)}`,
                  means: `Of the negatives, ${Math.round(fpr * 100)}% raise a false alarm; of the positives, ${Math.round(tpr * 100)}% are found. Top left would be perfect.`,
                }}
                cx={roc.sx(fpr)}
                cy={roc.sy(tpr)}
                r={4.5}
                fill={INK.a}
              />
            </Canvas>
            <p className="text-[0.78rem] text-muted">
              ROC curve: every threshold at once. The dot is yours. Blue scores are negatives,
              orange are positives.
            </p>
          </div>
        </div>
      }
      controls={
        <>
          <Slider label="Threshold" value={threshold} min={0} max={1} onChange={setThreshold} />
          <Slider
            label="How well the model separates"
            value={gap}
            min={0}
            max={4}
            step={0.1}
            digits={1}
            onChange={setGap}
          />
          <p className="text-[0.8125rem] text-muted">
            {positives} real positives and {negatives} negatives, so the classes are imbalanced, as
            they usually are.
          </p>
        </>
      }
      readouts={
        <>
          <Readout label="Recall" value={`${fmt(tpr * 100, 1)}%`} tone="a" />
          <Readout label="Precision" value={`${fmt(precision * 100, 1)}%`} tone="a" />
          <Readout label="False alarm rate" value={`${fmt(fpr * 100, 1)}%`} tone="b" />
          <Readout label="AUC" value={fmt(auc, 3)} tone="c" />
          <Readout label="Caught" value={`${Math.round(tp)} of ${positives}`} />
          <Readout label="False alarms" value={String(Math.round(fp))} />
        </>
      }
    />
  );
}
