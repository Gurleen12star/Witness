import { useMemo, useState } from "react";
import { fmt, INK } from "../math";
import { Slider } from "../kit";
import { Board, type Tool } from "./Board";
import { errorsOf, fitCurve, fitLine, pointSet, type Point } from "./maths";
import { pyLists, useShareCode } from "./share";
import { Bench, Group, Numbers, Pick, Press, Tick, ToolPicker } from "./parts";

const SETS = [
  { id: "line", label: "A straight trend" },
  { id: "curve", label: "A curve" },
  { id: "cloud", label: "No trend at all" },
  { id: "outlier", label: "One strange point" },
  { id: "empty", label: "Empty, I'll place them" },
] as const;
type SetId = (typeof SETS)[number]["id"];

/** Put points down and watch the best line, its misses and every number move with them. */
export function RegressionStudio() {
  const [set, setSet] = useState<SetId>("line");
  const [points, setPoints] = useState<Point[]>(() => pointSet("line", 18));
  const [tool, setTool] = useState<Tool>("add");
  const [residuals, setResiduals] = useState(true);
  const [squares, setSquares] = useState(false);
  const [mine, setMine] = useState(false);
  const [slope, setSlope] = useState(0.2);
  const [intercept, setIntercept] = useState(4);
  const [degree, setDegree] = useState(1);
  const [ridge, setRidge] = useState(0);

  const line = useMemo(() => fitLine(points), [points]);
  const curve = useMemo(
    () => (degree > 1 ? fitCurve(points, degree, ridge) : null),
    [points, degree, ridge],
  );
  const best = degree > 1 ? curve : line ? (x: number) => line.slope * x + line.intercept : null;
  const own = (x: number) => slope * x + intercept;
  const shown = mine ? own : best;
  const errors = best ? errorsOf(points, best) : null;
  const ownErrors = errorsOf(points, own);
  const live = mine ? ownErrors : errors;

  useShareCode(
    `import numpy as np

# your points from the board
${pyLists(points, ["x", "y"])}
x, y = np.array(x, float), np.array(y, float)

degree = ${mine ? 1 : degree}
if len(x) <= degree:
    raise SystemExit("Put a few more points on the board first.")

if degree == 1:
    w = ((x - x.mean()) * (y - y.mean())).sum() / ((x - x.mean()) ** 2).sum()
    b = y.mean() - w * x.mean()          # the line goes through the middle of all points
    guess = w * x + b
    print(f"slope w = {w:.3f}, intercept b = {b:.3f}")
else:
    line = np.polynomial.Polynomial.fit(x, y, degree)
    guess = line(x)

miss = y - guess
print(f"MSE = {np.mean(miss ** 2):.3f}, RMSE = {np.mean(miss ** 2) ** 0.5:.3f}")
print(f"R squared = {1 - (miss ** 2).sum() / ((y - y.mean()) ** 2).sum():.3f}")
print("largest miss at x =", x[np.abs(miss).argmax()])
`,
  );

  const load = (id: SetId) => {
    setSet(id);
    setPoints(id === "empty" ? [] : pointSet(id, 18));
  };

  return (
    <Bench
      tools={
        <>
          <ToolPicker tool={tool} onTool={setTool} />
          <Pick label="Points" value={set} options={SETS} onChange={load} />
          <Press onClick={() => load("empty")}>Clear</Press>
        </>
      }
      stage={
        <Board
          points={points}
          onChange={setPoints}
          tool={tool}
          colour={() => "#2563eb"}
          tell={(point, i) => {
            const guess = shown?.(point.x);
            if (guess === undefined)
              return {
                title: `Point ${i + 1}.`,
                values: `x = ${fmt(point.x)}, y = ${fmt(point.y)}`,
                means: "One point fits any line. Add a second one.",
              };
            const miss = point.y - guess;
            const f = mine ? { slope, intercept } : line;
            return {
              title: `Point ${i + 1}.`,
              values:
                degree === 1 && f
                  ? `x = ${fmt(point.x)}, y = ${fmt(point.y)}. Guess ${fmt(f.slope)} · ${fmt(point.x)} + ${fmt(f.intercept)} = ${fmt(guess)}`
                  : `x = ${fmt(point.x)}, y = ${fmt(point.y)}. Guess ${fmt(guess)}`,
              means: `Residual ${fmt(miss)}: the line is ${miss > 0 ? "too low" : "too high"} here by ${fmt(Math.abs(miss))}. Squared, that's ${fmt(miss * miss)}, its part of the error${live?.sse ? `: ${Math.round((100 * miss * miss) / live.sse)}% of the total` : ""}.`,
            };
          }}
          label={`${points.length} points. ${line ? `Best line: y = ${fmt(line.slope)}x + ${fmt(line.intercept)}` : "Two points make a line."}`}
          under={(p) => (
            <g>
              <clipPath id="regression-clip">
                <rect
                  x={p.sx(0)}
                  y={p.sy(10)}
                  width={p.sx(10) - p.sx(0)}
                  height={p.sy(0) - p.sy(10)}
                />
              </clipPath>
              <g clipPath="url(#regression-clip)">
                {shown &&
                  squares &&
                  points.map((point) => {
                    const top = p.sy(Math.max(point.y, shown(point.x)));
                    const size = Math.abs(p.sy(point.y) - p.sy(shown(point.x)));
                    return (
                      <rect
                        key={point.id}
                        x={p.sx(point.x)}
                        y={top}
                        width={size}
                        height={size}
                        fill={INK.a}
                        fillOpacity="0.13"
                        stroke={INK.a}
                        strokeOpacity="0.5"
                      />
                    );
                  })}
                {shown &&
                  residuals &&
                  points.map((point) => (
                    <line
                      key={point.id}
                      x1={p.sx(point.x)}
                      x2={p.sx(point.x)}
                      y1={p.sy(point.y)}
                      y2={p.sy(shown(point.x))}
                      stroke={INK.a}
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  ))}
                {best && (
                  <path
                    d={p.path(
                      Array.from({ length: 121 }, (_, i) => [i / 12, best(i / 12)] as const),
                    )}
                    fill="none"
                    stroke={INK.c}
                    strokeWidth={mine ? 2 : 3.5}
                    strokeDasharray={mine ? "7 6" : undefined}
                    className="studio-line"
                  />
                )}
                {mine && (
                  <path
                    d={p.path([
                      [0, own(0)],
                      [10, own(10)],
                    ])}
                    stroke={INK.ink}
                    strokeWidth="3.5"
                  />
                )}
              </g>
              {points.length < 2 && (
                <text
                  x={p.sx(5)}
                  y={p.sy(5)}
                  textAnchor="middle"
                  fontSize="17"
                  fontWeight="600"
                  fill={INK.ink}
                >
                  {points.length
                    ? "One more point makes a line"
                    : "Click anywhere to place a point"}
                </text>
              )}
            </g>
          )}
        />
      }
      side={
        <>
          <Group title={mine ? "Your line" : degree > 1 ? "The best curve" : "The best-fit line"}>
            {degree === 1 || mine ? (
              <p className="font-mono text-[1.0625rem] font-semibold break-words tabular-nums">
                {mine
                  ? `y = ${fmt(slope)}x ${intercept < 0 ? "−" : "+"} ${fmt(Math.abs(intercept))}`
                  : line
                    ? `y = ${fmt(line.slope)}x ${line.intercept < 0 ? "−" : "+"} ${fmt(Math.abs(line.intercept))}`
                    : "Needs two points"}
              </p>
            ) : (
              <p className="text-[0.875rem] text-muted">
                A curve with {degree + 1} coefficients. More of them bend closer to these points,
                and often further from new ones.
              </p>
            )}
            <Numbers
              rows={[
                {
                  label: "Mean squared error",
                  value: live ? fmt(live.mse, 3) : "—",
                  main: true,
                },
                { label: "Typical miss (RMSE)", value: live ? fmt(live.rmse) : "—" },
                { label: "R²", value: live?.r2 == null ? "—" : fmt(live.r2, 3) },
                {
                  label: "Coefficient (slope)",
                  value: mine ? fmt(slope) : line && degree === 1 ? fmt(line.slope, 3) : "—",
                },
                {
                  label: "Intercept",
                  value: mine
                    ? fmt(intercept)
                    : line && degree === 1
                      ? fmt(line.intercept, 3)
                      : "—",
                },
                { label: "Average miss (MAE)", value: live ? fmt(live.mae) : "—" },
                { label: "Points", value: String(points.length) },
              ]}
            />
            {mine && errors && ownErrors && (
              <p role="status" className="rounded-lg bg-surface px-3 py-2 text-[0.875rem]">
                {ownErrors.mse <= errors.mse * 1.02 + 0.002
                  ? "You've found the best line."
                  : `The best line's error is ${fmt(errors.mse, 3)}. Yours is ${fmt(ownErrors.mse / Math.max(errors.mse, 1e-6), 1)} times that.`}
              </p>
            )}
          </Group>
          <Group title="Show">
            <Tick checked={residuals} onChange={setResiduals}>
              Residuals: how far each point is
            </Tick>
            <Tick checked={squares} onChange={setSquares}>
              Their squares: what MSE adds up
            </Tick>
            <Tick
              checked={mine}
              onChange={(value) => {
                setMine(value);
                if (value) setDegree(1);
              }}
            >
              Draw my own line instead
            </Tick>
            {mine ? (
              <>
                <Slider label="Slope" value={slope} min={-2} max={2} onChange={setSlope} />
                <Slider
                  label="Intercept"
                  value={intercept}
                  min={-5}
                  max={12}
                  step={0.05}
                  onChange={setIntercept}
                />
              </>
            ) : (
              <>
                <Slider
                  label="Bends allowed (degree)"
                  value={degree}
                  min={1}
                  max={9}
                  step={1}
                  digits={0}
                  onChange={setDegree}
                />
                {degree > 1 && (
                  <Slider
                    label="Penalty for large bends (ridge)"
                    value={ridge}
                    min={0}
                    max={2}
                    step={0.01}
                    onChange={setRidge}
                  />
                )}
              </>
            )}
          </Group>
        </>
      }
    />
  );
}
