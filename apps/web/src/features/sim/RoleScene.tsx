import type { SimRoleId } from "@witness/shared";
import type { ReactNode } from "react";

/**
 * The scene on a simulation's card: the desk of that role, drawn in ink with one orange thing
 * that matters. Its moving part runs only while the card is pointed at.
 */
export function RoleScene({ role, seed }: { role: SimRoleId; seed: string }) {
  const random = seeded(seed);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 132"
      className="role-scene block h-auto w-full"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M0 118 H320" className="rs-line" strokeWidth="1.5" />
      {SCENES[role](random)}
    </svg>
  );
}

/** A repeatable random number, so each round's picture is its own and never changes. */
function seeded(text: string): () => number {
  const state = new Uint32Array([11]);
  for (const char of text) state[0] = (state[0] ?? 0) * 33 + char.charCodeAt(0);
  return () => {
    state[0] = Math.imul(state[0] ?? 0, 1664525) + 1013904223;
    return (state[0] ?? 0) / 4294967296;
  };
}

type Scene = (random: () => number) => ReactNode;
const r1 = (value: number) => Math.round(value * 10) / 10;

const box = (x: number, y: number, w: number, h: number, cls = "rs-box", rx = 8) => (
  <rect x={x} y={y} width={w} height={h} rx={rx} className={cls} />
);

/** A window with lines of writing in it: a chat, a file, a report. */
const lines = (x: number, y: number, widths: number[], cls = "rs-text", gap = 10) =>
  widths.map((width, i) => (
    <path
      key={`${x}-${i}`}
      d={`M${x} ${y + i * gap} h${width}`}
      className={i === 1 ? "rs-hot" : cls}
      strokeWidth="4"
    />
  ));

const SCENES: Record<SimRoleId, Scene> = {
  ai_engineer: (random) => (
    <>
      {box(28, 24, 104, 84)}
      {lines(42, 44, [56, 74, 38 + random() * 30, 62, 30])}
      <path d="M140 64 H188" className="rs-hot rs-march" strokeWidth="3" strokeDasharray="7 7" />
      {box(196, 24, 96, 84)}
      {[0, 1, 2].map((i) => (
        <g key={i} className="rs-lift" style={{ animationDelay: `${i * 140}ms` }}>
          {box(208, 34 + i * 23, 72, 17, i === 1 ? "rs-warm" : "rs-soft", 5)}
        </g>
      ))}
    </>
  ),
  agent_developer: () => (
    <>
      <circle cx="160" cy="66" r="40" className="rs-line" strokeWidth="2" />
      <circle
        cx="160"
        cy="66"
        r="40"
        className="rs-hot rs-orbit"
        strokeWidth="4"
        strokeDasharray="40 212"
      />
      {box(140, 48, 40, 36, "rs-ink", 10)}
      <circle cx="152" cy="64" r="3.5" className="rs-eye" />
      <circle cx="168" cy="64" r="3.5" className="rs-eye" />
      {[
        [52, 34],
        [52, 78],
        [234, 34],
        [234, 78],
      ].map(([x, y], i) => (
        <g key={`${x}-${y}`}>
          <path
            d={
              i < 2
                ? `M${(x ?? 0) + 38} ${(y ?? 0) + 13} L122 66`
                : `M${x} ${(y ?? 0) + 13} L198 66`
            }
            className="rs-line"
            strokeWidth="1.5"
            strokeDasharray="4 5"
          />
          {box(x ?? 0, y ?? 0, 38, 26, i === 2 ? "rs-warm" : "rs-box", 7)}
        </g>
      ))}
    </>
  ),
  ml_engineer: (random) => (
    <>
      <path d="M40 18 V104 H290" className="rs-line" strokeWidth="2" />
      <path
        d={`M46 26 C 84 ${r1(70 + random() * 14)} 130 86 284 ${r1(90 + random() * 6)}`}
        className="rs-hot rs-draw"
        pathLength={1}
        strokeWidth="3.5"
      />
      <path
        d="M46 34 C 96 80 140 78 180 70 S 252 48 284 40"
        className="rs-cool"
        strokeWidth="2.5"
      />
      <path d="M176 24 V104" className="rs-line" strokeWidth="1.5" strokeDasharray="4 6" />
      <circle cx="176" cy="71" r="6" className="rs-dot" />
    </>
  ),
  mlops_engineer: () => (
    <>
      {[36, 104, 172, 240].map((x, i) => (
        <g key={x}>
          {box(x, 44, 46, 44, i === 2 ? "rs-warm" : "rs-box")}
          <path d={`M${x + 12} 58 h22 M${x + 12} 68 h14`} className="rs-text" strokeWidth="3.5" />
          {i < 3 && <path d={`M${x + 48} 66 h18`} className="rs-line" strokeWidth="2" />}
        </g>
      ))}
      <circle r="5" className="rs-dot rs-travel" style={{ offsetPath: 'path("M36 34 H286")' }} />
      <path d="M36 34 H286" className="rs-line" strokeWidth="1" strokeDasharray="2 6" />
    </>
  ),
  dl_engineer: (random) => {
    const layers = [4, 5, 5, 3];
    const at = (layer: number, i: number): [number, number] => [
      64 + layer * 64,
      66 + (i - ((layers[layer] ?? 1) - 1) / 2) * 20,
    ];
    return (
      <>
        {layers.slice(0, -1).flatMap((count, layer) =>
          Array.from({ length: count }, (_, i) =>
            Array.from({ length: layers[layer + 1] ?? 0 }, (_, j) => {
              const [x1, y1] = at(layer, i);
              const [x2, y2] = at(layer + 1, j);
              const hot = random() > 0.86;
              return (
                <path
                  key={`${layer}${i}${j}`}
                  d={`M${x1} ${y1} L${x2} ${y2}`}
                  className={hot ? "rs-hot rs-march" : "rs-faint"}
                  strokeWidth={hot ? 2.2 : 1}
                  strokeDasharray={hot ? "6 5" : undefined}
                />
              );
            }),
          ),
        )}
        {layers.flatMap((count, layer) =>
          Array.from({ length: count }, (_, i) => {
            const [x, y] = at(layer, i);
            return <circle key={`${layer}-${i}`} cx={x} cy={y} r="6.5" className="rs-box" />;
          }),
        )}
      </>
    );
  },
  llm_engineer: (random) => (
    <>
      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 12 }, (_, col) => {
          const hidden = col > row * 2 + 3;
          return (
            <rect
              key={`${row}-${col}`}
              x={48 + col * 19}
              y={18 + row * 19}
              width="15"
              height="15"
              rx="4"
              className={hidden ? "rs-soft" : random() > 0.74 ? "rs-warm rs-blink" : "rs-cell"}
              style={{
                opacity: hidden ? 0.5 : r1(0.35 + random() * 0.65),
                animationDelay: `${r1(random())}s`,
              }}
            />
          );
        }),
      )}
    </>
  ),
  data_scientist: (random) => (
    <>
      <path d="M40 18 V104 H290" className="rs-line" strokeWidth="2" />
      <path d="M52 96 L276 30" className="rs-hot rs-draw" pathLength={1} strokeWidth="3" />
      {Array.from({ length: 20 }, (_, i) => {
        const x = 56 + i * 11.4;
        return (
          <circle
            key={i}
            cx={r1(x)}
            cy={r1(96 - ((x - 52) / 224) * 66 + (random() - 0.5) * 30)}
            r="4"
            className="rs-cooldot"
          />
        );
      })}
    </>
  ),
  ai_quality: () => (
    <>
      {box(60, 18, 130, 90)}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <circle cx="78" cy={36 + i * 19} r="6.5" className={i === 2 ? "rs-warm" : "rs-good"} />
          <path
            d={
              i === 2
                ? `M75.5 ${33.5 + i * 19} l5 5 m0 -5 l-5 5`
                : `M75 ${36 + i * 19} l2.2 2.4 l4 -5`
            }
            className="rs-tick"
            strokeWidth="1.8"
          />
          <path
            d={`M94 ${36 + i * 19} h${[70, 54, 78, 46][i]}`}
            className="rs-text"
            strokeWidth="4"
          />
        </g>
      ))}
      <g className="rs-scan">
        <circle cx="222" cy="58" r="26" className="rs-hot" strokeWidth="4" />
        <path d="M241 77 L262 98" className="rs-hot" strokeWidth="6" />
      </g>
    </>
  ),
  data_analyst: (random) => (
    <>
      {Array.from({ length: 8 }, (_, i) => {
        const height = i === 5 ? 26 : 38 + random() * 44;
        return (
          <rect
            key={i}
            x={50 + i * 29}
            y={r1(104 - height)}
            width="19"
            height={r1(height)}
            rx="4"
            className={`rs-bar ${i === 5 ? "rs-warm" : "rs-cell"}`}
            style={{ animationDelay: `${i * 70}ms` }}
          />
        );
      })}
      <path d="M40 106 H290" className="rs-line" strokeWidth="2" />
    </>
  ),
  data_engineer: () => (
    <>
      {[26, 60, 94].map((y) => (
        <g key={y}>
          {box(34, y - 10, 52, 22)}
          <path d={`M88 ${y} C 124 ${y} 122 62 146 62`} className="rs-line" strokeWidth="2" />
        </g>
      ))}
      <path d="M88 60 H146" className="rs-hot rs-march" strokeWidth="3" strokeDasharray="7 7" />
      {box(146, 42, 44, 40, "rs-warm")}
      <path d="M192 62 H226" className="rs-hot rs-march" strokeWidth="3" strokeDasharray="7 7" />
      <ellipse cx="256" cy="34" rx="28" ry="9" className="rs-box" />
      <path d="M228 34 V88 A28 9 0 0 0 284 88 V34" className="rs-box" />
      <path
        d="M228 52 A28 9 0 0 0 284 52 M228 70 A28 9 0 0 0 284 70"
        className="rs-line"
        strokeWidth="2"
      />
    </>
  ),
  research_engineer: (random) => (
    <>
      {box(46, 16, 92, 94, "rs-box", 4)}
      {lines(60, 34, [62, 48, 58, 40, 60, 34], "rs-text", 12)}
      <path d="M176 104 V26 M176 104 H284" className="rs-line" strokeWidth="2" />
      {[0, 1, 2].map((i) => {
        const y = 40 + i * 22;
        const x = 196 + i * 28 + random() * 10;
        return (
          <g key={i}>
            <path d={`M${r1(x - 13)} ${y} H${r1(x + 13)}`} className="rs-cool" strokeWidth="2.5" />
            <circle cx={r1(x)} cy={y} r="5.5" className={i === 2 ? "rs-dot" : "rs-cooldot"} />
          </g>
        );
      })}
    </>
  ),
  ai_product_manager: () => (
    <>
      <path
        d="M160 16 V108 M52 62 H268"
        className="rs-line"
        strokeWidth="1.5"
        strokeDasharray="4 6"
      />
      {[
        [74, 28],
        [112, 78],
        [186, 74],
      ].map(([x, y]) => (
        <g key={`${x}`}>{box(x ?? 0, y ?? 0, 42, 22, "rs-soft", 5)}</g>
      ))}
      <g className="rs-lift">
        {box(196, 22, 58, 30, "rs-warm", 6)}
        <path d="M206 33 h36 M206 42 h22" className="rs-onwarm" strokeWidth="3.5" />
      </g>
    </>
  ),
};
