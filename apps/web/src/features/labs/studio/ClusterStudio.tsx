import { useMemo, useState } from "react";
import { Slider } from "../kit";
import { fmt } from "../math";
import { PlayerBar } from "../player";
import { usePlayer } from "../use-player";
import { Board, type Tool } from "./Board";
import { GROUPS } from "./colour";
import {
  assign,
  dbscan,
  inertia,
  pointSet,
  recentre,
  pickCentres,
  type Point,
  type Spot,
} from "./maths";
import { pyLists, useShareCode } from "./share";
import { Bench, Group, Numbers, Pick, Press, ToolPicker } from "./parts";

const SETS = [
  { id: "groups", label: "Three groups" },
  { id: "moons", label: "Two moons" },
  { id: "rings", label: "A ring" },
  { id: "cloud", label: "One cloud" },
  { id: "empty", label: "Empty" },
] as const;
type SetId = (typeof SETS)[number]["id"];
type Way = "kmeans" | "dbscan";
type Frame = { centres: Spot[]; owner: number[]; say: string };

/** Every step of k-means, from the first centres until nothing moves. */
function runKmeans(points: readonly Point[], k: number, seed: number): Frame[] {
  if (points.length === 0) return [{ centres: [], owner: [], say: "Place some points first." }];
  let centres = pickCentres(points, k, seed);
  let owner = points.map(() => -1);
  const frames: Frame[] = [
    {
      centres,
      owner,
      say: `${centres.length} points are picked by chance to be the first centres.`,
    },
  ];
  for (let round = 0; round < 12; round++) {
    const next = assign(points, centres);
    const moved = next.filter((value, i) => value !== owner[i]).length;
    owner = next;
    frames.push({
      centres,
      owner,
      say: moved
        ? `Every point joins its nearest centre. ${moved} changed group.`
        : "No point changed group, so k-means is finished.",
    });
    if (!moved) break;
    centres = recentre(points, owner, centres);
    frames.push({ centres, owner, say: "Each centre moves to the middle of its own points." });
  }
  return frames;
}

/** Points without names, grouped two ways: around centres, or by following the crowd. */
export function ClusterStudio() {
  const [set, setSet] = useState<SetId>("groups");
  const [points, setPoints] = useState<Point[]>(() => pointSet("groups", 60));
  const [tool, setTool] = useState<Tool>("add");
  const [way, setWay] = useState<Way>("kmeans");
  const [k, setK] = useState(3);
  const [seed, setSeed] = useState(1);
  const [reach, setReach] = useState(1);
  const [crowd, setCrowd] = useState(4);

  const frames = useMemo(() => runKmeans(points, k, seed), [points, k, seed]);
  const player = usePlayer(frames.length, 900);
  const frame = frames[player.step] ?? frames[0];
  const groups = useMemo(() => dbscan(points, reach, crowd), [points, reach, crowd]);
  const owner = way === "kmeans" ? (frame?.owner ?? []) : groups;
  const centres = way === "kmeans" ? (frame?.centres ?? []) : [];
  const elbow = useMemo(
    () =>
      points.length < 2
        ? []
        : [1, 2, 3, 4, 5, 6, 7].map((n) => {
            // The best of a few starts, as a library would do it.
            const ends = [1, 2, 3, 4].flatMap((start) => runKmeans(points, n, start).at(-1) ?? []);
            return Math.min(...ends.map((end) => inertia(points, end.owner, end.centres)));
          }),
    [points],
  );
  const tallest = Math.max(1, ...elbow);
  const colourAt = (index: number) => {
    const group = owner[index] ?? -1;
    return group < 0 ? "#8a8a88" : (GROUPS[group % GROUPS.length] ?? GROUPS[0]);
  };

  useShareCode(
    `import numpy as np
from sklearn.cluster import DBSCAN, KMeans
from sklearn.metrics import silhouette_score

# your points from the board
${pyLists(points, ["x", "y"])}
X = np.column_stack([x, y])
if len(X) < 8:
    raise SystemExit("Put at least eight points on the board first.")

for k in range(2, 7):
    model = KMeans(k, n_init=10, random_state=0).fit(X)
    print(f"k = {k}: inertia {model.inertia_:7.1f}, silhouette {silhouette_score(X, model.labels_):.2f}")

groups = DBSCAN(eps=${reach}, min_samples=${crowd}).fit_predict(X)
print("DBSCAN finds", len(set(groups) - {-1}), "groups and", (groups == -1).sum(), "lonely points")
`,
  );

  return (
    <Bench
      tools={
        <>
          <ToolPicker tool={tool} onTool={setTool} />
          <Pick
            label="Points"
            value={set}
            options={SETS}
            onChange={(id) => {
              setSet(id);
              setPoints(id === "empty" ? [] : pointSet(id, 60));
              player.go(0);
            }}
          />
          <Pick
            label="Method"
            value={way}
            options={[
              { id: "kmeans", label: "k-means" },
              { id: "dbscan", label: "DBSCAN" },
            ]}
            onChange={setWay}
          />
        </>
      }
      stage={
        <>
          <Board
            points={points}
            onChange={setPoints}
            tool={tool}
            colour={(_, index) => colourAt(index)}
            tell={(point, i) => {
              const group = owner[i] ?? -1;
              const values = `(${fmt(point.x)}, ${fmt(point.y)})`;
              if (way === "dbscan") {
                const near = points.filter(
                  (other) => Math.hypot(other.x - point.x, other.y - point.y) <= reach,
                ).length;
                return {
                  title:
                    group < 0 ? `Point ${i + 1} is noise.` : `Point ${i + 1}, group ${group + 1}.`,
                  values: `${values}, ${near} points within ${fmt(reach)}, itself included`,
                  means:
                    near >= crowd
                      ? `At least ${crowd}: a core point. It pulls its neighbours into the group.`
                      : group < 0
                        ? `Fewer than ${crowd}, and no core point near: it belongs to nobody.`
                        : `Fewer than ${crowd}, but near a core point: it's on the edge of the group.`,
                };
              }
              const far = centres.map((c) => Math.hypot(point.x - c.x, point.y - c.y));
              return {
                title: group < 0 ? `Point ${i + 1}.` : `Point ${i + 1}, group ${group + 1}.`,
                values: `${values}${far.length ? `; to the centres: ${far.map((d) => fmt(d)).join(", ")}` : ""}`,
                means:
                  group < 0
                    ? "The centres are only just placed. Next, it joins the nearest."
                    : `Centre ${group + 1} is the nearest. Its distance squared, ${fmt((far[group] ?? 0) ** 2)}, is what this point adds to the inertia.`,
              };
            }}
            label={`${points.length} points in ${new Set(owner.filter((g) => g >= 0)).size} groups.`}
            under={(p) => (
              <g pointerEvents="none">
                {centres.length > 0 &&
                  points.map((point, i) => {
                    const centre = centres[owner[i] ?? -1];
                    return (
                      centre && (
                        <line
                          key={point.id}
                          x1={p.sx(point.x)}
                          y1={p.sy(point.y)}
                          x2={p.sx(centre.x)}
                          y2={p.sy(centre.y)}
                          stroke={colourAt(i)}
                          strokeOpacity="0.32"
                          className="studio-link"
                        />
                      )
                    );
                  })}
                {way === "dbscan" &&
                  points.map((point, i) => (
                    <circle
                      key={point.id}
                      cx={p.sx(point.x)}
                      cy={p.sy(point.y)}
                      r={p.sx(reach) - p.sx(0)}
                      fill={colourAt(i)}
                      fillOpacity="0.07"
                    />
                  ))}
              </g>
            )}
            over={(p) => (
              <g pointerEvents="none">
                {centres.map((centre, i) => (
                  <g
                    key={i}
                    className="studio-centre"
                    style={{ transform: `translate(${p.sx(centre.x)}px, ${p.sy(centre.y)}px)` }}
                  >
                    <circle
                      r="15"
                      fill={GROUPS[i % GROUPS.length]}
                      stroke="#ffffff"
                      strokeWidth="3"
                    />
                    <path
                      d="M-6 0H6M0-6V6"
                      stroke="#ffffff"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </g>
            )}
          />
          <div className="grid gap-2.5 border-t border-line px-3 py-3">
            {way === "kmeans" ? (
              <>
                <PlayerBar player={player} />
                <p aria-live="polite" className="text-[0.875rem]">
                  {frame?.say}
                </p>
              </>
            ) : (
              <p className="text-[0.875rem]">
                A group grows from any point with enough others inside its circle. Grey points are
                in no group.
              </p>
            )}
          </div>
        </>
      }
      side={
        way === "kmeans" ? (
          <>
            <Group title="k-means">
              <Slider
                label="Groups (k)"
                value={k}
                min={1}
                max={7}
                step={1}
                digits={0}
                onChange={(value) => {
                  setK(value);
                  player.go(0);
                }}
              />
              <Press
                onClick={() => {
                  setSeed(seed + 1);
                  player.go(0);
                }}
              >
                Start from other centres
              </Press>
              <Numbers
                rows={[
                  {
                    label: "Inertia: all squared distances to a centre",
                    value: owner.some((g) => g >= 0)
                      ? fmt(inertia(points, owner, centres), 1)
                      : "—",
                    main: true,
                  },
                ]}
              />
            </Group>
            <Group title="How many groups?">
              <div
                className="flex h-28 items-end gap-2"
                role="img"
                aria-label="Inertia for one to seven groups"
              >
                {elbow.map((value, i) => (
                  <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                    <span
                      className={`w-full rounded-t-md transition-[height] duration-300 ${i + 1 === k ? "bg-signal" : "bg-line-strong"}`}
                      style={{ height: `${Math.max(2, (value / tallest) * 86)}px` }}
                    />
                    <span className="text-[0.75rem] text-muted tabular-nums">{i + 1}</span>
                  </div>
                ))}
              </div>
              <p className="text-[0.8125rem] text-muted">
                Inertia always falls. Look for the bend, where one more group stops helping much.
              </p>
            </Group>
          </>
        ) : (
          <Group title="DBSCAN">
            <Slider
              label="How far a circle reaches"
              value={reach}
              min={0.3}
              max={2.5}
              step={0.05}
              onChange={setReach}
            />
            <Slider
              label="Points that make a crowd"
              value={crowd}
              min={2}
              max={10}
              step={1}
              digits={0}
              onChange={setCrowd}
            />
            <Numbers
              rows={[
                {
                  label: "Groups found",
                  value: String(new Set(groups.filter((g) => g >= 0)).size),
                  main: true,
                },
                { label: "In no group", value: String(groups.filter((g) => g < 0).length) },
              ]}
            />
            <p className="text-[0.8125rem] text-muted">
              Try the moons and the ring: k-means can&apos;t follow those shapes, and this can.
            </p>
          </Group>
        )
      }
    />
  );
}
