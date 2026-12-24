import { useMemo, useState } from "react";
import { Slider } from "../kit";
import { fmt } from "../math";
import { Board, type Tool } from "./Board";
import { CLASS, split, splitStrip } from "./colour";
import {
  askTree,
  growTree,
  knn,
  logistic,
  naiveBayes,
  pointSet,
  scoreOf,
  type Model,
  type Point,
  type TreeNode,
} from "./maths";
import { pyLists, useShareCode } from "./share";
import { Bench, Group, Numbers, Pick, Press, Strip, Tick, ToolPicker } from "./parts";

const SETS = [
  { id: "two", label: "Two clouds" },
  { id: "moons", label: "Two moons" },
  { id: "rings", label: "A ring" },
  { id: "corners", label: "Opposite corners" },
  { id: "empty", label: "Empty" },
] as const;
type SetId = (typeof SETS)[number]["id"];

const MODELS: { id: Model; label: string; idea: string }[] = [
  {
    id: "knn",
    label: "Nearest neighbours",
    idea: "Each place asks the closest points and takes a vote.",
  },
  {
    id: "logistic",
    label: "Logistic regression",
    idea: "One edge across the whole board, with a soft change beside it.",
  },
  {
    id: "tree",
    label: "Decision tree",
    idea: "One yes-or-no question at a time, so every edge is straight up or across.",
  },
  {
    id: "bayes",
    label: "Naive Bayes",
    idea: "Each class is a cloud. A place belongs to the cloud it's deeper inside.",
  },
];

/** Put down two kinds of points and see how four models would divide the board. */
export function ClassifyStudio() {
  const [set, setSet] = useState<SetId>("moons");
  const [points, setPoints] = useState<Point[]>(() => pointSet("moons", 60));
  const [tool, setTool] = useState<Tool>("add");
  const [pen, setPen] = useState(0);
  const [model, setModel] = useState<Model>("knn");
  const [k, setK] = useState(5);
  const [depth, setDepth] = useState(3);
  const [curved, setCurved] = useState(false);

  const kinds = new Set(points.map((p) => p.label)).size;
  const tree = useMemo(
    () => (model === "tree" ? growTree(points, depth) : null),
    [model, points, depth],
  );
  const ask = useMemo(() => {
    if (tree) return askTree(tree);
    if (model === "logistic") return logistic(points, curved);
    if (model === "bayes") return naiveBayes(points);
    return knn(points, Math.min(k, Math.max(1, points.length)));
  }, [tree, model, points, k, curved]);
  const score = scoreOf(points, ask);
  const info = MODELS.find((entry) => entry.id === model);
  const NAMES = ["blue", "orange"];
  useShareCode(
    `import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures
from sklearn.tree import DecisionTreeClassifier

# your points from the board: 0 is blue, 1 is orange
${pyLists(points, ["x1", "x2"])}
label = [${points.map((p) => p.label).join(", ")}]
X, y = np.column_stack([x1, x2]), np.array(label)
if len(set(label)) < 2 or np.bincount(y).min() < 5:
    raise SystemExit("Put at least five points of each colour on the board first.")

models = {
    "nearest neighbours": KNeighborsClassifier(${Math.min(k, Math.max(1, points.length))}),
    "logistic regression": make_pipeline(PolynomialFeatures(${curved ? 2 : 1}), LogisticRegression(max_iter=1000)),
    "tree": DecisionTreeClassifier(max_depth=${depth}, random_state=0),
    "naive Bayes": GaussianNB(),
}
for name, model in models.items():
    seen = model.fit(X, y).score(X, y)
    new = cross_val_score(model, X, y, cv=5).mean()
    print(f"{name:20} on these points {seen:.0%}, on points held back {new:.0%}")
`,
  );

  return (
    <Bench
      tools={
        <>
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
              setPoints(id === "empty" ? [] : pointSet(id, 60));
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
            const chance = kinds > 1 ? ask(point.x, point.y) : point.label;
            const says = chance >= 0.5 ? 1 : 0;
            return {
              title: `Point ${i + 1} is ${NAMES[point.label]}.`,
              values: `(${fmt(point.x)}, ${fmt(point.y)}), chance of orange ${Math.round(chance * 100)}%`,
              means:
                kinds < 2
                  ? "With one colour only, there's nothing to divide yet."
                  : `The model says ${NAMES[says]}, ${says === point.label ? "which is right" : "which is wrong: that's why it wears a ring"}. ${Math.abs(chance - 0.5) < 0.15 ? "It's close to the border, so the model isn't sure." : "It's well inside one side, so the model is sure."}`,
            };
          }}
          label={`${points.length} points of two kinds, divided by ${info?.label.toLowerCase()}.`}
          field={kinds > 1 ? { at: (x, y) => split(ask(x, y)), key: ask } : undefined}
          under={(p) =>
            kinds < 2 && (
              <text
                x={p.sx(5)}
                y={p.sy(5)}
                textAnchor="middle"
                fontSize="17"
                fontWeight="600"
                fill="var(--ink)"
              >
                Add some points of both colours
              </text>
            )
          }
          over={(p) => {
            // A ring around every point the model gets wrong.
            if (kinds < 2) return null;
            return points
              .filter((point) => (ask(point.x, point.y) >= 0.5 ? 1 : 0) !== point.label)
              .map((point) => (
                <circle
                  key={point.id}
                  cx={p.sx(point.x)}
                  cy={p.sy(point.y)}
                  r="11.5"
                  fill="none"
                  stroke="#111111"
                  strokeWidth="2"
                  pointerEvents="none"
                />
              ));
          }}
        />
      }
      side={
        <>
          <Group title="Model">
            <div role="radiogroup" aria-label="Model" className="grid gap-1.5">
              {MODELS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  role="radio"
                  aria-checked={model === entry.id}
                  onClick={() => setModel(entry.id)}
                  className="rounded-lg border border-line px-3 py-2 text-left text-[0.875rem] font-medium transition-colors hover:border-ink aria-checked:border-signal aria-checked:bg-signal-soft"
                >
                  {entry.label}
                </button>
              ))}
            </div>
            <p className="text-[0.8125rem] text-muted">{info?.idea}</p>
            {model === "knn" && (
              <Slider
                label="Neighbours asked (k)"
                value={k}
                min={1}
                max={25}
                step={2}
                digits={0}
                onChange={setK}
              />
            )}
            {model === "tree" && (
              <Slider
                label="Questions deep"
                value={depth}
                min={1}
                max={8}
                step={1}
                digits={0}
                onChange={setDepth}
              />
            )}
            {model === "logistic" && (
              <Tick checked={curved} onChange={setCurved}>
                Let the edge bend (add squares)
              </Tick>
            )}
            <Strip background={splitStrip} low="Surely blue" high="Surely orange" />
          </Group>
          <Group title="On these points">
            <Numbers
              rows={[
                {
                  label: "Right answers",
                  value: points.length ? `${Math.round(score.accuracy * 100)}%` : "—",
                  main: true,
                },
                {
                  label: "Precision (orange)",
                  value: score.precision === null ? "—" : fmt(score.precision),
                },
                {
                  label: "Recall (orange)",
                  value: score.recall === null ? "—" : fmt(score.recall),
                },
              ]}
            />
            <table className="w-full text-center text-[0.8125rem]">
              <caption className="mb-1.5 text-left text-muted">
                Confusion matrix. A black ring marks each mistake.
              </caption>
              <thead className="text-muted">
                <tr>
                  <td />
                  <th scope="col" className="pb-1 font-medium">
                    Says blue
                  </th>
                  <th scope="col" className="pb-1 font-medium">
                    Says orange
                  </th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {(
                  [
                    ["Is blue", score.tn, score.fp],
                    ["Is orange", score.fn, score.tp],
                  ] as const
                ).map(([name, a, b], row) => (
                  <tr key={name}>
                    <th scope="row" className="pr-2 text-left font-sans font-medium text-muted">
                      {name}
                    </th>
                    {[a, b].map((value, col) => (
                      <td
                        key={col}
                        className={`border border-line py-2 font-semibold ${row === col ? "bg-success-soft" : value ? "bg-signal-soft" : ""}`}
                      >
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Group>
        </>
      }
      below={
        tree && kinds > 1 ? (
          <section
            aria-label="The tree"
            className="min-w-0 rounded-2xl border border-line bg-canvas p-4"
          >
            <h3 className="text-[0.9375rem] font-semibold">The tree it grew</h3>
            <p className="mt-0.5 mb-3 text-[0.8125rem] text-muted">
              Every point starts at the top and follows its answers down.
            </p>
            <div
              role="group"
              aria-label="The tree, drawn"
              className="overflow-x-auto"
              // Wider than a phone, so the keyboard has to reach it to scroll.
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
              tabIndex={0}
            >
              <TreeChart tree={tree} />
            </div>
          </section>
        ) : undefined
      }
    />
  );
}

type Placed = {
  node: TreeNode;
  x: number;
  y: number;
  from?: { x: number; y: number; yes: boolean };
};

/** The tree as a flowchart: a question in each box, an answer at the end of each branch. */
function TreeChart({ tree }: { tree: TreeNode }) {
  const placed: Placed[] = [];
  let leaf = 0;
  let deepest = 0;
  const walk = (node: TreeNode, level: number): number => {
    deepest = Math.max(deepest, level);
    const slot = placed.length;
    placed.push({ node, x: 0, y: level });
    let x: number;
    if (node.kind === "leaf") x = leaf++;
    else {
      const low = walk(node.low, level + 1);
      const high = walk(node.high, level + 1);
      x = (low + high) / 2;
    }
    const here = placed[slot];
    if (here) here.x = x;
    return x;
  };
  walk(tree, 0);
  const width = Math.max(1, leaf) * 92;
  const at = (p: { x: number; y: number }) => ({ x: p.x * 92 + 46, y: p.y * 78 + 26 });
  const find = (node: TreeNode) => placed.find((p) => p.node === node);
  return (
    <svg
      role="img"
      aria-label={`A decision tree with ${leaf} answers`}
      viewBox={`0 0 ${width} ${deepest * 78 + 54}`}
      style={{ width, minWidth: width }}
      className="mx-auto block"
      fontSize="12"
    >
      {placed.flatMap((p) => {
        if (p.node.kind === "leaf") return [];
        const from = at(p);
        return ([p.node.low, p.node.high] as const).map((child, i) => {
          const to = at(find(child) ?? p);
          return (
            <g key={`${p.x}-${p.y}-${i}`}>
              <path
                d={`M${from.x} ${from.y + 17}C${from.x} ${from.y + 42} ${to.x} ${to.y - 42} ${to.x} ${to.y - 17}`}
                stroke="var(--line-strong)"
                strokeWidth="1.8"
                fill="none"
              />
              <text
                x={(from.x + to.x) / 2 + (i ? 9 : -9)}
                y={(from.y + to.y) / 2 + 4}
                textAnchor={i ? "start" : "end"}
                fill="var(--muted)"
                fontSize="11"
              >
                {i ? "no" : "yes"}
              </text>
            </g>
          );
        });
      })}
      {placed.map((p) => {
        const { x, y } = at(p);
        const node = p.node;
        return node.kind === "leaf" ? (
          <g key={`${p.x}-${p.y}`}>
            <rect
              x={x - 34}
              y={y - 17}
              width="68"
              height="34"
              rx="17"
              fill={CLASS[node.share >= 0.5 ? 1 : 0]}
            />
            <text x={x} y={y + 4} textAnchor="middle" fill="#ffffff" fontWeight="600">
              {node.count} {node.count === 1 ? "point" : "points"}
            </text>
          </g>
        ) : (
          <g key={`${p.x}-${p.y}`}>
            <rect
              x={x - 42}
              y={y - 17}
              width="84"
              height="34"
              rx="8"
              fill="var(--surface)"
              stroke="var(--line-strong)"
              strokeWidth="1.5"
            />
            <text x={x} y={y + 4} textAnchor="middle" fill="var(--ink)" fontWeight="600">
              {node.axis} &lt; {fmt(node.cut, 1)}?
            </text>
          </g>
        );
      })}
    </svg>
  );
}
