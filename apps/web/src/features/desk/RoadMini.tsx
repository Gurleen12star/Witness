import type { DeskCourseId } from "@witness/shared";
import { useMemo } from "react";
import { useReducedMotion } from "@/lib/motion";
import { arrow, layersOf, outline, STAGE_ICON, STAGE_TONE, type Box } from "./flow";

const W = 168;
const H = 96;
const GAP_X = 84;
const GAP_Y = 34;

/**
 * A roadmap's own map, small: its real courses as boxes, in the shapes and colours of the big one,
 * with their real arrows. What the student has finished is filled in, and a light runs along the
 * route, so no two roadmaps draw the same picture and every picture says something true.
 */
export function RoadMini({
  courses,
  progress,
  label,
}: {
  courses: readonly DeskCourseId[];
  progress: Readonly<Record<string, number>>;
  label: string;
}) {
  const still = useReducedMotion();
  const map = useMemo(() => {
    const layers = layersOf(courses);
    // A long map turns back on itself, like the big one, so its boxes stay easy to see.
    const columns = layers.length + 1;
    const perBand = columns > 6 ? Math.ceil(columns / 2) : columns;
    const bandOf = (column: number) => Math.floor(column / perBand);
    const tallest = (band: number) =>
      Math.max(1, ...layers.filter((_, i) => bandOf(i) === band).map((layer) => layer.length));
    const bandHeight = (band: number) => tallest(band) * H + (tallest(band) - 1) * GAP_Y;
    const top = (band: number) => (band === 0 ? 0 : bandHeight(0) + GAP_Y * 2.4);
    const place = (column: number, tall: number, width: number) => {
      const band = bandOf(column);
      const along = column % perBand;
      const slot = band % 2 ? perBand - 1 - along : along;
      return {
        x: slot * (W + GAP_X) + (W - width) / 2,
        y: top(band) + (bandHeight(band) - tall) / 2,
      };
    };
    const boxes = new Map<DeskCourseId, Box>();
    layers.forEach((layer, column) => {
      const at = place(column, layer.length * H + (layer.length - 1) * GAP_Y, W);
      layer.forEach((node, row) =>
        boxes.set(node.id, { x: at.x, y: at.y + row * (H + GAP_Y), w: W, h: H }),
      );
    });
    const flag: Box = { ...place(layers.length, 68, 68), w: 68, h: 68 };
    const nodes = layers.flat();
    const all = [...boxes.values()];
    const link = (from: Box, to: Box, a: number, b: number) =>
      arrow(from, to, all, bandOf(a) === bandOf(b));
    const edges = nodes.flatMap((node) =>
      node.needs.flatMap((need) => {
        const from = boxes.get(need);
        const to = boxes.get(node.id);
        const fromLayer = layers.findIndex((layer) => layer.some((entry) => entry.id === need));
        const toLayer = layers.findIndex((layer) => layer.includes(node));
        return from && to
          ? [{ key: `${need}-${node.id}`, from: need, path: link(from, to, fromLayer, toLayer) }]
          : [];
      }),
    );
    for (const node of layers.at(-1) ?? []) {
      const from = boxes.get(node.id);
      if (from)
        edges.push({
          key: `${node.id}-goal`,
          from: node.id,
          path: link(from, flag, layers.length - 1, layers.length),
        });
    }
    // One unbroken way through the map, for the light to run along.
    const route: DeskCourseId[] = [];
    let at = layers.at(-1)?.[0];
    while (at) {
      route.unshift(at.id);
      const need: DeskCourseId | undefined = at.needs[0];
      at = need ? nodes.find((node) => node.id === need) : undefined;
    }
    const centre = (box: Box) => `${box.x + box.w / 2},${box.y + box.h / 2}`;
    const run =
      "M" +
      [...route.flatMap((id) => boxes.get(id) ?? []), flag].map((box) => centre(box)).join("L");
    const width = perBand * W + (perBand - 1) * GAP_X;
    const height = bandOf(columns - 1) ? top(1) + bandHeight(1) : bandHeight(0);
    return { nodes, boxes, edges, flag, run, width, height };
  }, [courses]);

  const pad = 26;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`${-pad} ${-pad} ${map.width + pad * 2} ${map.height + pad * 2}`}
      preserveAspectRatio="xMidYMid meet"
      className="road-mini h-44 w-full px-5 py-4"
    >
      {map.edges.map((edge, index) => {
        const done = (progress[edge.from] ?? 0) >= 1;
        return (
          <path
            key={edge.key}
            d={edge.path}
            pathLength={1}
            fill="none"
            stroke={done ? "var(--signal)" : "var(--line-strong)"}
            strokeWidth={done ? 9 : 6}
            strokeLinecap="round"
            className="road-mini-edge"
            style={{ animationDelay: `${200 + index * 70}ms` }}
          />
        );
      })}
      {!still && (
        <circle r="11" fill="var(--signal)" className="road-mini-light">
          <animateMotion
            dur={`${Math.max(4, map.nodes.length * 0.8)}s`}
            repeatCount="indefinite"
            path={map.run}
          />
        </circle>
      )}
      {map.nodes.map((node, index) => {
        const box = map.boxes.get(node.id);
        if (!box) return null;
        const share = progress[node.id] ?? 0;
        const tone = STAGE_TONE[node.stage];
        const { edge, detail } = outline(node.stage, box);
        return (
          <g key={node.id} className="road-mini-box" style={{ animationDelay: `${index * 60}ms` }}>
            {detail && node.stage === "deep" && (
              <path d={detail} fill="none" stroke={tone} strokeWidth="5" />
            )}
            <path
              d={edge}
              fill={`color-mix(in srgb, ${tone} ${share >= 1 ? 90 : 16}%, var(--canvas))`}
              stroke={tone}
              strokeWidth="6"
              strokeLinejoin="round"
            />
            {share > 0 && share < 1 && (
              <path
                d={edge}
                pathLength={1}
                fill="none"
                stroke="var(--signal)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={`${share} 1`}
              />
            )}
            {detail && node.stage !== "deep" && (
              <path d={detail} fill="none" stroke={tone} strokeWidth="5" />
            )}
            <path
              d={STAGE_ICON[node.stage]}
              transform={`translate(${box.x + box.w / 2 - (node.stage === "deep" ? 31 : 24)} ${box.y + box.h / 2 - (node.stage === "deep" ? 17 : node.stage === "llm" ? 29 : 22)}) scale(2)`}
              fill="none"
              stroke={share >= 1 ? "var(--canvas)" : tone}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
      <g>
        <circle cx={map.flag.x + 34} cy={map.flag.y + 34} r="34" fill="var(--ink)" />
        <path
          d={`M${map.flag.x + 25},${map.flag.y + 52}V${map.flag.y + 17}h24l-6,9 6,9h-24`}
          fill="none"
          stroke="var(--signal)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
