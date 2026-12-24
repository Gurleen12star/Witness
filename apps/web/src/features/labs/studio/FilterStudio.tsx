import { useEffect, useRef, useState, type PointerEvent } from "react";
import { at, clamp, fmt } from "../math";
import { css, heat, heatStrip } from "./colour";
import { useShareCode } from "./share";
import { Bench, Group, Pick, Press, Strip, Tick } from "./parts";

const N = 28;
type Grid = number[];

const KERNELS = [
  { id: "vertical", label: "Finds upright edges", k: [-1, 0, 1, -2, 0, 2, -1, 0, 1] },
  { id: "flat", label: "Finds level edges", k: [-1, -2, -1, 0, 0, 0, 1, 2, 1] },
  { id: "outline", label: "Finds every outline", k: [-1, -1, -1, -1, 8, -1, -1, -1, -1] },
  { id: "blur", label: "Blurs", k: [1, 1, 1, 1, 1, 1, 1, 1, 1].map((v) => v / 9) },
  { id: "sharpen", label: "Sharpens", k: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
  { id: "same", label: "Changes nothing", k: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
];

/** Shapes drawn by formula: a value from 0 to 1 for every place on the paper. */
const SHAPES: { id: string; label: string; f: (x: number, y: number) => number }[] = [
  {
    id: "seven",
    label: "A seven",
    f: (x, y) => {
      const bar = Math.abs(y - 6.5) < 1.8 && x > 6 && x < 21 ? 1 : 0;
      const leg = y > 6 && y < 24 ? clamp(2.3 - Math.abs(x - (20.2 - (y - 6) * 0.52)), 0, 1) : 0;
      return Math.max(bar, leg);
    },
  },
  {
    id: "ring",
    label: "A zero",
    f: (x, y) => clamp(2.2 - Math.abs(Math.hypot((x - 13.5) * 1.25, y - 13.5) - 8.5), 0, 1),
  },
  {
    id: "house",
    label: "A house",
    f: (x, y) => {
      const roof = y > 4 && y < 13 && Math.abs(x - 13.5) < (y - 4) * 1.15 ? 0.75 : 0;
      const wall = y >= 13 && y < 24 && Math.abs(x - 13.5) < 7.5 ? 0.45 : 0;
      const door = y >= 17 && y < 24 && Math.abs(x - 13.5) < 2 ? 1 : 0;
      return Math.max(roof, wall, door);
    },
  },
  { id: "empty", label: "Empty, I'll draw", f: () => 0 },
];
const shape = (id: string): Grid => {
  const f = SHAPES.find((entry) => entry.id === id)?.f ?? (() => 0);
  return Array.from({ length: N * N }, (_, i) => f(i % N, Math.floor(i / N)));
};

function filter(image: Grid, kernel: readonly number[], relu: boolean): Grid {
  return Array.from({ length: (N - 2) * (N - 2) }, (_, i) => {
    const [x, y] = [i % (N - 2), Math.floor(i / (N - 2))];
    let sum = 0;
    for (let k = 0; k < 9; k++)
      sum += at(kernel, k) * at(image, (y + Math.floor(k / 3)) * N + x + (k % 3));
    return relu ? Math.max(0, sum) : sum;
  });
}

const pool = (map: Grid): Grid =>
  Array.from({ length: 13 * 13 }, (_, i) => {
    const [x, y] = [(i % 13) * 2, Math.floor(i / 13) * 2];
    return Math.max(
      at(map, y * 26 + x),
      at(map, y * 26 + x + 1),
      at(map, (y + 1) * 26 + x),
      at(map, (y + 1) * 26 + x + 1),
    );
  });

/** Draw something, slide a small window over it, and see what a convolution layer passes on. */
export function FilterStudio() {
  const [image, setImage] = useState<Grid>(() => shape("seven"));
  const [from, setFrom] = useState("seven");
  const [kernelId, setKernelId] = useState("vertical");
  const [custom, setCustom] = useState<number[] | null>(null);
  const [relu, setRelu] = useState(true);
  const [spot, setSpot] = useState({ x: 16, y: 11 });
  const preset = KERNELS.find((entry) => entry.id === kernelId) ?? KERNELS[0];
  const kernel = custom ?? preset?.k ?? [];
  const map = filter(image, kernel, relu);
  const small = pool(map);
  const window3 = Array.from({ length: 9 }, (_, k) =>
    at(image, (spot.y + Math.floor(k / 3)) * N + spot.x + (k % 3)),
  );
  const sum = window3.reduce((total, value, k) => total + value * at(kernel, k), 0);

  useShareCode(`import numpy as np
import matplotlib.pyplot as plt

# your picture: 0 is black, 9 is white
rows = """
${Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => Math.round(at(image, y * N + x) * 9)).join("")).join("\n")}
""".split()
picture = np.array([[int(dot) for dot in row] for row in rows]) / 9
kernel = np.array([
${[0, 1, 2]
  .map(
    (r) =>
      `    [${kernel
        .slice(r * 3, r * 3 + 3)
        .map((v) => Math.round(v * 1000) / 1000)
        .join(", ")}],`,
  )
  .join("\n")}
])

size = len(picture) - 2
found = np.zeros((size, size))
for i in range(size):
    for j in range(size):
        found[i, j] = (picture[i:i + 3, j:j + 3] * kernel).sum()    # one place of the window
print("strongest place:", np.unravel_index(found.argmax(), found.shape), "value", found.max().round(2))
print("one value by hand:", (picture[${spot.y}:${spot.y + 3}, ${spot.x}:${spot.x + 3}] * kernel).sum().round(2))

fig, ax = plt.subplots(1, 2, figsize=(7, 3.4))
ax[0].imshow(picture, cmap="gray"); ax[0].set_title("the picture")
ax[1].imshow(${relu ? "np.maximum(0, found)" : "found"}, cmap="inferno"); ax[1].set_title("what the filter found")
plt.show()
`);

  const paint = (x: number, y: number) =>
    setImage((current) =>
      current.map((value, i) => {
        const far = Math.hypot((i % N) - x, Math.floor(i / N) - y);
        return Math.max(value, clamp(1.7 - far, 0, 1));
      }),
    );

  return (
    <Bench
      tools={
        <>
          <Pick
            label="Picture"
            value={from}
            options={SHAPES}
            onChange={(id) => {
              setFrom(id);
              setImage(shape(id));
            }}
          />
          <Pick
            label="Filter"
            value={kernelId}
            options={KERNELS}
            onChange={(id) => {
              setKernelId(id);
              setCustom(null);
            }}
          />
          <Press onClick={() => setImage(shape("empty"))}>Clear</Press>
        </>
      }
      stage={
        <div className="grid min-w-0 gap-5 p-4 sm:grid-cols-2 sm:p-5">
          <Pixels
            title="1. The picture"
            hint="Draw on it with your mouse or finger."
            size={N}
            values={image}
            top={1}
            grey
            mark={{ ...spot, size: 3 }}
            onDraw={paint}
          />
          <Pixels
            title="2. What the filter found"
            hint="Click a square to see how it was made."
            size={N - 2}
            values={map}
            top={Math.max(0.001, ...map.map(Math.abs))}
            mark={{ ...spot, size: 1 }}
            onPick={(x, y) => setSpot({ x, y })}
          />
          <div className="min-w-0 sm:col-span-2">
            <h3 className="text-[0.9375rem] font-semibold">How one square is made</h3>
            <p className="mt-0.5 mb-3 text-[0.8125rem] text-muted">
              The nine numbers under the window, each times the filter&apos;s number, added up.
            </p>
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <Nine values={window3} label="Under the window" />
              <span className="text-[1.25rem] text-muted">×</span>
              <Nine
                values={kernel}
                label="The filter"
                onChange={(k, value) => {
                  const next = [...kernel];
                  next[k] = value;
                  setCustom(next);
                }}
              />
              <span className="text-[1.25rem] text-muted">=</span>
              <p>
                <span className="block font-mono text-[1.75rem] font-semibold text-signal tabular-nums">
                  {fmt(relu ? Math.max(0, sum) : sum)}
                </span>
                {relu && sum < 0 && (
                  <span className="block text-[0.8125rem] text-muted">
                    It was {fmt(sum)}; ReLU turns it into 0.
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      }
      side={
        <>
          <Group title="After the filter">
            <Tick checked={relu} onChange={setRelu}>
              ReLU: keep only what&apos;s above zero
            </Tick>
            <Strip
              background={heatStrip}
              low={relu ? "Nothing here" : "Strongly negative"}
              high="Strong match"
            />
          </Group>
          <Group title="3. Max pooling">
            <p className="text-[0.8125rem] text-muted">
              The largest of every four squares. The picture gets half as wide and still shows where
              the edges are.
            </p>
            <Pixels
              size={13}
              values={small}
              top={Math.max(0.001, ...small.map(Math.abs))}
              title=""
            />
            <p className="text-[0.8125rem] text-muted tabular-nums">
              {N} × {N}, then {N - 2} × {N - 2}, then 13 × 13
            </p>
          </Group>
        </>
      }
    />
  );
}

function Pixels({
  title,
  hint,
  size,
  values,
  top,
  grey = false,
  mark,
  onDraw,
  onPick,
}: {
  title: string;
  hint?: string;
  size: number;
  values: Grid;
  top: number;
  grey?: boolean;
  mark?: { x: number; y: number; size: number };
  onDraw?: (x: number, y: number) => void;
  onPick?: (x: number, y: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const low = Math.min(...values) < 0;
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    values.forEach((value, i) => {
      const share = low ? value / (top * 2) + 0.5 : value / top;
      const shade = Math.round(24 + clamp(share, 0, 1) * 226);
      context.fillStyle = grey ? `rgb(${shade} ${shade} ${shade})` : css(heat(share));
      context.fillRect(i % size, Math.floor(i / size), 1, 1);
    });
  }, [values, size, top, grey, low]);
  const act = (event: PointerEvent<HTMLDivElement>) => {
    if (event.type === "pointermove" && event.buttons !== 1) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = clamp(Math.floor(((event.clientX - box.left) / box.width) * size), 0, size - 1);
    const y = clamp(Math.floor(((event.clientY - box.top) / box.height) * size), 0, size - 1);
    onDraw?.(x, y);
    onPick?.(x, y);
  };
  return (
    <figure className="min-w-0">
      {title && (
        <figcaption className="mb-2">
          <span className="block text-[0.9375rem] font-semibold">{title}</span>
          {hint && <span className="block text-[0.8125rem] text-muted">{hint}</span>}
        </figcaption>
      )}
      <div
        className={`relative aspect-square w-full overflow-hidden rounded-xl ${onDraw || onPick ? "cursor-crosshair touch-none" : ""}`}
        onPointerDown={act}
        onPointerMove={act}
      >
        <canvas
          ref={canvas}
          width={size}
          height={size}
          role="img"
          aria-label={title || "The pooled picture"}
          className="size-full [image-rendering:pixelated]"
        />
        {mark && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute border-[3px] border-[#ff6b1a] shadow-[0_0_0_1.5px_#ffffff]"
            style={{
              left: `${(mark.x / size) * 100}%`,
              top: `${(mark.y / size) * 100}%`,
              width: `${(mark.size / size) * 100}%`,
              height: `${(mark.size / size) * 100}%`,
            }}
          />
        )}
      </div>
    </figure>
  );
}

function Nine({
  values,
  label,
  onChange,
}: {
  values: readonly number[];
  label: string;
  onChange?: (index: number, value: number) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-3 gap-1">
      {values.map((value, i) =>
        onChange ? (
          <input
            key={i}
            type="number"
            step="0.5"
            aria-label={`Filter number ${i + 1}`}
            value={Number(value.toFixed(2))}
            onChange={(event) =>
              onChange(i, clamp(Number(event.currentTarget.value) || 0, -20, 20))
            }
            className="h-9 w-14 rounded-md border border-line-strong bg-canvas text-center font-mono text-[0.8125rem] tabular-nums"
          />
        ) : (
          <span
            key={i}
            className="grid h-9 w-14 place-items-center rounded-md bg-surface font-mono text-[0.8125rem] tabular-nums"
          >
            {fmt(value, 1)}
          </span>
        ),
      )}
    </div>
  );
}
