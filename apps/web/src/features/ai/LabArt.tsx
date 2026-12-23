import type { LabId } from "@witness/shared";
import type { ReactNode } from "react";

/**
 * The little picture on each Lab card: a still frame of the simulation inside, drawn from the
 * same idea. It moves only while the card is pointed at or focused.
 */
type Motif =
  | "valley"
  | "fit"
  | "groups"
  | "tree"
  | "net"
  | "matrix"
  | "bars"
  | "bell"
  | "arrows"
  | "tokens"
  | "loop"
  | "flow"
  | "wave"
  | "picture"
  | "map"
  | "maze";

const MOTIF: Record<LabId, Motif> = {
  "loop-trace": "tokens",
  vectors: "arrows",
  "dot-product": "arrows",
  "matrix-transform": "matrix",
  derivative: "valley",
  distribution: "bell",
  "central-limit": "bell",
  bayes: "matrix",
  "linear-fit": "fit",
  "gradient-descent": "valley",
  "descent-3d": "valley",
  "momentum-race": "valley",
  "bias-variance": "wave",
  regularization: "wave",
  logistic: "wave",
  threshold: "bell",
  knn: "groups",
  "tree-split": "tree",
  "random-forest": "tree",
  boosting: "tree",
  "svm-margin": "groups",
  kmeans: "groups",
  pca: "fit",
  backtest: "wave",
  "matrix-factorization": "matrix",
  neuron: "net",
  "forward-pass": "net",
  backprop: "net",
  "vanishing-gradient": "bars",
  dropout: "net",
  "batch-norm": "bell",
  tokenizer: "tokens",
  embeddings: "map",
  attention: "arrows",
  "attention-matrix": "matrix",
  "transformer-block": "flow",
  softmax: "bars",
  sampling: "bars",
  "kv-cache": "matrix",
  lora: "matrix",
  preferences: "bars",
  quantization: "bars",
  "mixture-of-experts": "net",
  "gpu-memory": "bars",
  convolution: "picture",
  "vit-patches": "picture",
  autoencoder: "net",
  diffusion: "picture",
  bandit: "bars",
  "q-learning": "maze",
  "policy-gradient": "bell",
  chunking: "tokens",
  "vector-search": "map",
  rerank: "bars",
  "agent-loop": "loop",
  "agent-memory": "tokens",
  mcp: "flow",
  "multi-agent": "loop",
  "data-leakage": "matrix",
  "feature-store": "flow",
  "ci-pipeline": "flow",
  canary: "matrix",
  "ab-test": "wave",
  drift: "bell",
  autoscaling: "bars",
  batching: "tokens",
  growth: "wave",
  "log-scale": "wave",
  "expected-value": "fit",
  poisson: "bars",
  correlation: "fit",
  "confidence-interval": "wave",
  "p-value": "bell",
  entropy: "wave",
  "cross-entropy": "wave",
  "kl-divergence": "bars",
  "learning-curve": "wave",
  "lr-schedule": "wave",
  "class-imbalance": "bars",
  calibration: "wave",
  "expected-cost": "valley",
  activations: "wave",
  "weight-init": "fit",
  "gradient-clipping": "fit",
  "conv-size": "picture",
  "positional-encoding": "wave",
  perplexity: "wave",
  "context-cost": "wave",
  "speculative-decoding": "tokens",
  "scaling-law": "wave",
  "queue-wait": "wave",
  "cache-hit": "fit",
  "error-budget": "bars",
  "model-routing": "fit",
};

/** A repeatable random number for each card, so its picture is its own and never changes. */
function seeded(text: string) {
  let state = 7;
  for (const char of text) state = (state * 31 + char.charCodeAt(0)) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const round = (value: number) => Math.round(value * 10) / 10;

export function LabArt({ sim }: { sim: LabId }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 110"
      className="lab-art block h-auto w-full"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {draw(MOTIF[sim], seeded(sim))}
    </svg>
  );
}

function draw(motif: Motif, random: () => number): ReactNode {
  switch (motif) {
    case "valley": {
      const low = 100 + random() * 50;
      const path = `M10 20 C ${round(low - 60)} 30 ${round(low - 40)} 92 ${round(low)} 92 S ${round(low + 40)} 46 ${round(low + 58)} 52 S 214 60 232 14`;
      return (
        <>
          <path d={path} className="art-line" strokeWidth="3" />
          <path d={`${path} V108 H10 Z`} className="art-wash" />
          <circle r="7" className="art-dot art-roll" style={{ offsetPath: `path("${path}")` }} />
        </>
      );
    }
    case "fit": {
      const tilt = random() * 24 - 6;
      return (
        <>
          <path
            d={`M14 ${round(92 + tilt / 3)} L226 ${round(24 + tilt)}`}
            className="art-hot art-sway"
            strokeWidth="3"
          />
          {Array.from({ length: 13 }, (_, i) => {
            const x = 20 + i * 16.5;
            const y = 92 + tilt / 3 - ((x - 14) / 212) * (68 - tilt) + (random() - 0.5) * 34;
            return <circle key={i} cx={round(x)} cy={round(y)} r="4" className="art-cool" />;
          })}
        </>
      );
    }
    case "groups":
      return (
        <>
          <path
            d="M96 104 C 104 74 130 60 140 6"
            className="art-line art-sway"
            strokeWidth="2.5"
            strokeDasharray="6 7"
          />
          {Array.from({ length: 22 }, (_, i) => {
            const side = i % 2;
            return (
              <circle
                key={i}
                cx={round((side ? 184 : 58) + (random() - 0.5) * 78)}
                cy={round(55 + (random() - 0.5) * 76)}
                r="4.5"
                className={side ? "art-cool" : "art-warm"}
              />
            );
          })}
        </>
      );
    case "tree":
      return (
        <>
          <path
            d="M120 18 L70 50 M120 18 L170 50 M70 50 L44 86 M70 50 L96 86 M170 50 L146 86 M170 50 L198 86"
            className="art-line art-grow"
            strokeWidth="2.5"
          />
          {[
            [120, 18],
            [70, 50],
            [170, 50],
          ].map(([x, y]) => (
            <rect
              key={x}
              x={(x ?? 0) - 15}
              y={(y ?? 0) - 9}
              width="30"
              height="18"
              rx="6"
              className="art-box"
            />
          ))}
          {[44, 96, 146, 198].map((x) => (
            <circle
              key={x}
              cx={x}
              cy="88"
              r="9"
              className={random() > 0.5 ? "art-warm" : "art-cool"}
            />
          ))}
        </>
      );
    case "net": {
      const layers = [3, 4, 4, 2];
      const at = (layer: number, i: number): [number, number] => [
        36 + layer * 56,
        55 + (i - ((layers[layer] ?? 1) - 1) / 2) * 25,
      ];
      return (
        <>
          {layers.slice(0, -1).flatMap((n, layer) =>
            Array.from({ length: n }, (_, i) =>
              Array.from({ length: layers[layer + 1] ?? 0 }, (_, j) => {
                const [x1, y1] = at(layer, i);
                const [x2, y2] = at(layer + 1, j);
                const hot = random() > 0.78;
                return (
                  <path
                    key={`${layer}-${i}-${j}`}
                    d={`M${x1} ${y1} L${x2} ${y2}`}
                    className={hot ? "art-hot art-run" : "art-faint"}
                    strokeWidth={hot ? 2 : 1}
                  />
                );
              }),
            ),
          )}
          {layers.flatMap((n, layer) =>
            Array.from({ length: n }, (_, i) => {
              const [x, y] = at(layer, i);
              return <circle key={`${layer}-${i}`} cx={x} cy={y} r="7" className="art-box" />;
            }),
          )}
        </>
      );
    }
    case "matrix":
      return Array.from({ length: 50 }, (_, i) => {
        const level = random();
        return (
          <rect
            key={i}
            x={26 + (i % 10) * 19}
            y={8 + Math.floor(i / 10) * 19}
            width="16"
            height="16"
            rx="4"
            className={level > 0.55 ? "art-warm art-blink" : "art-cool"}
            style={{
              opacity: round(0.18 + level * 0.8),
              animationDelay: `${round(random() * 1.4)}s`,
            }}
          />
        );
      });
    case "bars":
      return (
        <>
          {Array.from({ length: 9 }, (_, i) => {
            const height = 16 + random() * 74;
            return (
              <rect
                key={i}
                x={22 + i * 22}
                y={round(100 - height)}
                width="15"
                height={round(height)}
                rx="4"
                className={`art-bar ${i === 3 ? "art-warm" : "art-cool"}`}
                style={{ animationDelay: `${i * 60}ms` }}
              />
            );
          })}
          <path d="M14 101 H226" className="art-line" strokeWidth="2" />
        </>
      );
    case "bell": {
      const centre = 88 + random() * 20;
      const hill = (c: number, w: number) =>
        `M10 100 C ${round(c - w)} 100 ${round(c - w * 0.45)} 16 ${round(c)} 16 S ${round(c + w)} 100 230 100`;
      return (
        <>
          <path d={`${hill(centre, 58)} Z`} className="art-wash-cool" />
          <path d={hill(centre, 58)} className="art-line" strokeWidth="2.5" />
          <path d={hill(centre + 44, 66)} className="art-hot art-slide" strokeWidth="2.5" />
        </>
      );
    }
    case "arrows": {
      const angle = 0.25 + random() * 0.6;
      const tip = (length: number, a: number): [number, number] => [
        round(48 + Math.cos(a) * length),
        round(94 - Math.sin(a) * length),
      ];
      const [ax, ay] = tip(150, angle * 0.5);
      const [bx, by] = tip(98, angle + 0.55);
      return (
        <>
          <path d="M24 94 H226 M48 104 V10" className="art-faint" strokeWidth="1.5" />
          <path d={`M48 94 L${ax} ${ay}`} className="art-line" strokeWidth="3.5" />
          <circle cx={ax} cy={ay} r="6" className="art-cool" />
          <g className="art-turn" style={{ transformOrigin: "48px 94px" }}>
            <path d={`M48 94 L${bx} ${by}`} className="art-hot" strokeWidth="3.5" />
            <circle cx={bx} cy={by} r="6" className="art-warm" />
          </g>
        </>
      );
    }
    case "tokens":
      return [0, 1, 2].flatMap((row) => {
        let x = 18;
        return Array.from({ length: 6 }, (_, i) => {
          const width = 16 + random() * 34;
          if (x + width > 224) return null;
          const chip = (
            <rect
              key={`${row}-${i}`}
              x={round(x)}
              y={14 + row * 30}
              width={round(width)}
              height="22"
              rx="7"
              className={`art-chip ${random() > 0.68 ? "art-warm" : "art-box"}`}
              style={{ animationDelay: `${(row * 6 + i) * 45}ms` }}
            />
          );
          x += width + 6;
          return chip;
        });
      });
    case "loop":
      return (
        <>
          <circle cx="120" cy="55" r="38" className="art-line" strokeWidth="2.5" />
          <circle
            cx="120"
            cy="55"
            r="38"
            className="art-hot art-orbit"
            strokeWidth="4"
            strokeDasharray="34 205"
          />
          {[
            [120, 17],
            [153, 74],
            [87, 74],
          ].map(([x, y], i) => (
            <circle key={x} cx={x} cy={y} r="12" className={i === 0 ? "art-warm" : "art-box"} />
          ))}
        </>
      );
    case "flow":
      return (
        <>
          <path d="M20 55 H220" className="art-line" strokeWidth="2.5" />
          <path
            d="M20 55 H220"
            className="art-hot art-march"
            strokeWidth="3"
            strokeDasharray="10 190"
          />
          {[36, 92, 148, 204].map((x, i) => (
            <rect
              key={x}
              x={x - 19}
              y={i % 2 ? 34 : 40}
              width="38"
              height={i % 2 ? 42 : 30}
              rx="9"
              className={i === 2 ? "art-warm" : "art-box"}
            />
          ))}
        </>
      );
    case "wave": {
      const points = Array.from({ length: 12 }, (_, i) => [
        round(14 + i * 19.3),
        round(60 + Math.sin(i * 0.9 + random() * 0.6) * 26 - i * 1.6),
      ]);
      const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
      return (
        <>
          <path d={line} className="art-line" strokeWidth="2.5" />
          <path
            d={`M14 84 C 70 80 110 ${round(30 + random() * 20)} 226 26`}
            className="art-hot art-draw"
            pathLength={1}
            strokeWidth="3"
          />
          {points.map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="3.5" className="art-cool" />
          ))}
        </>
      );
    }
    case "picture":
      return Array.from({ length: 72 }, (_, i) => {
        const col = i % 12;
        const row = Math.floor(i / 12);
        const inside = ((col - 5.5) / 4.4) ** 2 + ((row - 2.5) / 2.3) ** 2 < 1;
        const clear = col > 4;
        const level = clear ? (inside ? 0.95 : 0.12) : 0.15 + random() * 0.75;
        return (
          <rect
            key={i}
            x={30 + col * 15}
            y={10 + row * 15}
            width="13"
            height="13"
            rx="3"
            className={`${inside && clear ? "art-warm" : "art-cool"} ${clear ? "" : "art-blink"}`}
            style={{ opacity: round(level), animationDelay: `${round(random() * 1.2)}s` }}
          />
        );
      });
    case "map": {
      const dots = Array.from({ length: 26 }, () => [
        round(20 + random() * 200),
        round(12 + random() * 86),
      ]);
      const centre = [120, 55];
      const near = [...dots]
        .sort(
          (a, b) =>
            Math.hypot((a[0] ?? 0) - 120, (a[1] ?? 0) - 55) -
            Math.hypot((b[0] ?? 0) - 120, (b[1] ?? 0) - 55),
        )
        .slice(0, 5);
      return (
        <>
          <circle
            cx="120"
            cy="55"
            r="42"
            className="art-hot art-pulse"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />
          {near.map(([x, y]) => (
            <path
              key={`${x}-${y}`}
              d={`M${centre[0]} ${centre[1]} L${x} ${y}`}
              className="art-hot"
              strokeWidth="1.5"
            />
          ))}
          {dots.map(([x, y]) => (
            <circle key={`${x}-${y}-d`} cx={x} cy={y} r="4" className="art-cool" />
          ))}
          <circle cx="120" cy="55" r="7" className="art-warm" />
        </>
      );
    }
    case "maze":
      return (
        <>
          {Array.from({ length: 40 }, (_, i) => {
            const wall = [3, 11, 13, 19, 21, 22, 34, 27].includes(i);
            return (
              <rect
                key={i}
                x={42 + (i % 8) * 20}
                y={6 + Math.floor(i / 8) * 20}
                width="17"
                height="17"
                rx="4"
                className={wall ? "art-wall" : "art-cool"}
                style={{ opacity: wall ? 1 : round(0.12 + (i % 8) * 0.09) }}
              />
            );
          })}
          <path
            d="M50 94 V74 H70 V54 H110 V34 H150 V14 H190"
            className="art-hot art-draw"
            pathLength={1}
            strokeWidth="4"
          />
          <circle cx="190" cy="14" r="6" className="art-warm" />
        </>
      );
  }
}
