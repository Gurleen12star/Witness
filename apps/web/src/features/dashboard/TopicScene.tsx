import type { CSSProperties, ReactNode } from "react";
import { themeFor } from "./roadmap-theme";

/**
 * A small animated picture of what a roadmap is about, for its card and its page: a developer at
 * a laptop for full stack, a neural network for AI, a growing chart for data, and so on. Light
 * and quiet on purpose, so text near it stays easy to read; it stops moving when motion is off.
 */

type Props = {
  roadmap: string;
  /** Kept for the same call shape as the road it replaces: drawn as progress dots. */
  levels: number;
  share: number;
  size?: "card" | "banner";
  label: string;
};

type Topic =
  | "developer"
  | "kanban"
  | "rocket"
  | "stack"
  | "interface"
  | "server"
  | "network"
  | "chart"
  | "pipeline"
  | "vision"
  | "chat"
  | "books"
  | "interview";

const BY_ID: Record<string, Topic> = {
  "product-full-stack": "developer",
  "service-full-stack": "kanban",
  "startup-full-stack": "rocket",
  mern: "stack",
  "front-end": "interface",
  "back-end-node": "server",
  "python-back-end": "server",
  "java-back-end": "server",
  "goal-internship": "interview",
  "goal-placement": "interview",
  "goal-switch": "chart",
  "goal-gate": "books",
  "goal-higher": "books",
  "goal-projects": "rocket",
};

/** The scene for a roadmap: by id, then by the words in it. */
function topicOf(id: string): Topic {
  const known = BY_ID[id];
  if (known) return known;
  const words = id.toLowerCase();
  if (/mlops|devops|cloud/.test(words)) return "pipeline";
  if (/cv_|vision/.test(words)) return "vision";
  if (/nlp|genai|llm/.test(words)) return "chat";
  if (/data_|analyst|scientist/.test(words)) return "chart";
  if (/research|applied/.test(words)) return "books";
  if (/interview/.test(words)) return "interview";
  if (/ai_|ml_|agent/.test(words)) return "network";
  return "developer";
}

const W = 360;
const H = 132;

export function TopicScene({ roadmap, levels, share, size = "card", label }: Props) {
  const theme = themeFor(roadmap);
  const topic = topicOf(roadmap);
  const dots = Math.max(2, Math.min(8, levels + 1));
  const reached = Math.round(share * (dots - 1));
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio={size === "banner" ? "xMidYMid slice" : "xMidYMid meet"}
      className={`topic-scene block w-full ${size === "banner" ? "h-36 sm:h-44" : "h-[132px]"}`}
      style={{ "--accent": theme.accent } as CSSProperties}
      data-topic={topic}
    >
      <rect width={W} height={H} fill="var(--accent)" opacity="0.06" />
      <g opacity="0.9">{SCENES[topic]()}</g>
      <g aria-hidden="true">
        {Array.from({ length: dots }, (_, i) => (
          <circle
            key={i}
            cx={W / 2 - ((dots - 1) * 14) / 2 + i * 14}
            cy={H - 10}
            r={i <= reached && share > 0 ? 3.5 : 3}
            fill={i <= reached && share > 0 ? "var(--accent)" : "var(--line-strong)"}
          />
        ))}
      </g>
    </svg>
  );
}

const A = "var(--accent)";
const INK = "var(--ink)";
const SOFT = "var(--line-strong)";
const PAPER = "var(--canvas)";

function Card({
  x,
  y,
  w,
  h,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  children?: ReactNode;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="8" fill={PAPER} stroke={SOFT} />
      {children}
    </g>
  );
}

const SCENES: Record<Topic, () => ReactNode> = {
  // Someone building a product end to end: typing code, the page appearing, data flowing to a server.
  developer: () => (
    <g>
      <Card x={150} y={18} w={96} h={62}>
        <rect x={150} y={18} width={96} height={12} rx="8" fill={A} opacity="0.25" />
        <rect
          className="ts-grow"
          x={160}
          y={38}
          width={56}
          height={6}
          rx="3"
          fill={A}
          opacity="0.7"
        />
        <rect className="ts-grow ts-d1" x={160} y={50} width={40} height={6} rx="3" fill={SOFT} />
        <rect className="ts-grow ts-d2" x={160} y={62} width={64} height={6} rx="3" fill={SOFT} />
      </Card>
      <Card x={268} y={26} w={64} h={74}>
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={276} y={36 + i * 20} width={48} height={14} rx="3" fill="none" stroke={SOFT} />
            <circle className={`ts-blink ts-d${i}`} cx={284} cy={43 + i * 20} r="2.5" fill={A} />
          </g>
        ))}
      </Card>
      <path className="ts-flow" d="M246 50 H268" stroke={A} strokeWidth="2" strokeDasharray="4 4" />
      {/* The developer and the laptop. */}
      <circle cx={70} cy={48} r={12} fill={INK} opacity="0.85" />
      <path d="M50 102 Q70 62 90 102 Z" fill={INK} opacity="0.85" />
      <path d="M96 96 h44 l8 -26 h-44 z" fill={PAPER} stroke={INK} strokeOpacity="0.6" />
      <rect className="ts-grow" x={108} y={78} width={22} height={3} rx="1.5" fill={A} />
      <rect x={30} y={102} width={130} height={4} rx="2" fill={SOFT} />
      <path
        className="ts-flow"
        d="M140 80 Q148 60 150 50"
        fill="none"
        stroke={A}
        strokeWidth="2"
        strokeDasharray="3 4"
      />
    </g>
  ),
  // Client work moving across a board.
  kanban: () => (
    <g>
      {["To do", "Doing", "Done"].map((name, i) => (
        <g key={name}>
          <rect x={40 + i * 100} y={16} width={84} height={92} rx="8" fill={PAPER} stroke={SOFT} />
          <rect x={52 + i * 100} y={26} width={40} height={5} rx="2.5" fill={SOFT} />
          <rect
            x={50 + i * 100}
            y={40 + (i % 2) * 22}
            width={64}
            height={16}
            rx="4"
            fill={A}
            opacity="0.15"
          />
        </g>
      ))}
      <rect
        className="ts-slide"
        x={50}
        y={74}
        width={64}
        height={16}
        rx="4"
        fill={A}
        opacity="0.75"
      />
    </g>
  ),
  // A launch: a rocket lifting off over a rising line.
  rocket: () => (
    <g>
      <path
        className="ts-draw"
        d="M30 104 L90 92 L140 96 L200 70 L260 58 L330 26"
        fill="none"
        stroke={A}
        strokeWidth="2.5"
        strokeOpacity="0.6"
      />
      <g className="ts-lift">
        <path
          d="M180 30 q12 18 10 44 h-20 q-2 -26 10 -44z"
          fill={PAPER}
          stroke={INK}
          strokeOpacity="0.7"
        />
        <circle cx={180} cy={52} r={4} fill={A} />
        <path className="ts-blink" d="M174 76 q6 14 12 0z" fill={A} />
      </g>
    </g>
  ),
  // Four layers stacking: database, server, front end, runtime.
  stack: () => (
    <g>
      {["MongoDB", "Express", "React", "Node"].map((name, i) => (
        <g key={name} className={`ts-drop ts-d${i}`}>
          <rect
            x={110 + i * 6}
            y={88 - i * 20}
            width={140 - i * 12}
            height={16}
            rx="5"
            fill={A}
            opacity={0.25 + i * 0.15}
          />
          <text x={180} y={100 - i * 20} textAnchor="middle" fontSize="9" fill={INK} opacity="0.7">
            {name}
          </text>
        </g>
      ))}
    </g>
  ),
  // A page assembling from components.
  interface: () => (
    <g>
      <Card x={90} y={14} w={180} h={96}>
        <rect x={90} y={14} width={180} height={14} rx="8" fill={A} opacity="0.2" />
        <rect
          className="ts-fade"
          x={102}
          y={38}
          width={70}
          height={40}
          rx="5"
          fill={A}
          opacity="0.35"
        />
        <rect className="ts-fade ts-d1" x={180} y={38} width={78} height={10} rx="3" fill={SOFT} />
        <rect className="ts-fade ts-d2" x={180} y={54} width={60} height={10} rx="3" fill={SOFT} />
        <rect
          className="ts-fade ts-d3"
          x={102}
          y={86}
          width={156}
          height={14}
          rx="7"
          fill={A}
          opacity="0.6"
        />
      </Card>
      <path className="ts-cursor" d="M0 0 l0 14 l4 -4 l4 8 l3 -2 l-4 -7 l6 0z" fill={INK} />
    </g>
  ),
  // Requests going into servers and a database.
  server: () => (
    <g>
      {[0, 1].map((r) => (
        <g key={r}>
          <rect x={150} y={22 + r * 36} width={70} height={28} rx="5" fill={PAPER} stroke={SOFT} />
          <circle className={`ts-blink ts-d${r}`} cx={162} cy={36 + r * 36} r="3" fill={A} />
          <rect x={172} y={33 + r * 36} width={36} height={5} rx="2.5" fill={SOFT} />
        </g>
      ))}
      <ellipse cx={290} cy={36} rx={26} ry={8} fill={PAPER} stroke={SOFT} />
      <path d="M264 36 v40 a26 8 0 0 0 52 0 v-40" fill={PAPER} stroke={SOFT} />
      {[0, 1, 2].map((i) => (
        <circle key={i} className={`ts-packet ts-d${i}`} cx={60} cy={50} r="4" fill={A} />
      ))}
      <path d="M40 50 H150 M220 50 H264" stroke={SOFT} strokeDasharray="3 4" />
    </g>
  ),
  // A neural network with signals passing through it.
  network: () => {
    const layers = [[30, 66, 102], [24, 52, 80, 108], [44, 88], [66]];
    const xs = [80, 150, 220, 290];
    const lines: ReactNode[] = [];
    layers.forEach((ys, l) => {
      const next = layers[l + 1];
      if (!next) return;
      ys.forEach((y) =>
        next.forEach((y2, j) =>
          lines.push(
            <line
              key={`${l}-${y}-${j}`}
              x1={xs[l]}
              y1={y}
              x2={xs[l + 1]}
              y2={y2}
              stroke={SOFT}
              strokeWidth="1"
            />,
          ),
        ),
      );
    });
    return (
      <g>
        {lines}
        <path
          className="ts-signal"
          d="M80 66 L150 52 L220 44 L290 66"
          fill="none"
          stroke={A}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {layers.flatMap((ys, l) =>
          ys.map((y, i) => (
            <circle
              key={`${l}${i}`}
              className={`ts-pulse ts-d${(l + i) % 4}`}
              cx={xs[l]}
              cy={y}
              r={7}
              fill={PAPER}
              stroke={A}
              strokeWidth="2"
            />
          )),
        )}
      </g>
    );
  },
  // Bars growing and a trend line drawing over them.
  chart: () => (
    <g>
      {[38, 58, 46, 74, 64, 90].map((h, i) => (
        <rect
          key={i}
          className={`ts-bar ts-d${i % 4}`}
          x={70 + i * 38}
          y={108 - h}
          width={24}
          height={h}
          rx="4"
          fill={A}
          opacity="0.3"
        />
      ))}
      <path
        className="ts-draw"
        d="M82 72 L120 54 L158 64 L196 38 L234 46 L272 22"
        fill="none"
        stroke={A}
        strokeWidth="2.5"
      />
      <line x1={60} y1={108} x2={300} y2={108} stroke={SOFT} />
    </g>
  ),
  // Build, test and deploy, with a change travelling through.
  pipeline: () => (
    <g>
      {["Build", "Test", "Deploy"].map((name, i) => (
        <g key={name}>
          <rect x={50 + i * 100} y={46} width={70} height={32} rx="8" fill={PAPER} stroke={SOFT} />
          <text x={85 + i * 100} y={66} textAnchor="middle" fontSize="10" fill={INK} opacity="0.7">
            {name}
          </text>
        </g>
      ))}
      <path d="M120 62 H150 M220 62 H250" stroke={SOFT} strokeDasharray="3 4" />
      <circle className="ts-travel" cx={50} cy={40} r="6" fill={A} />
      <path
        d="M250 32 q8 -14 24 -8 q14 -10 26 4 q14 2 10 14 h-58 q-10 -4 -2 -10z"
        fill={A}
        opacity="0.15"
      />
    </g>
  ),
  // A photo with a detection box finding the object.
  vision: () => (
    <g>
      <Card x={110} y={14} w={140} h={96}>
        <circle cx={200} cy={44} r={10} fill={A} opacity="0.3" />
        <path d="M120 100 L160 62 L190 86 L214 70 L240 100 Z" fill={A} opacity="0.25" />
      </Card>
      <rect
        className="ts-scan"
        x={150}
        y={54}
        width={48}
        height={40}
        rx="3"
        fill="none"
        stroke={A}
        strokeWidth="2.5"
      />
      <rect className="ts-fade ts-d2" x={150} y={44} width={34} height={10} rx="2" fill={A} />
    </g>
  ),
  // A question and an answer appearing token by token.
  chat: () => (
    <g>
      <rect x={60} y={20} width={150} height={28} rx="12" fill={PAPER} stroke={SOFT} />
      <rect x={72} y={31} width={110} height={6} rx="3" fill={SOFT} />
      <rect x={150} y={60} width={160} height={44} rx="12" fill={A} opacity="0.15" />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          className={`ts-fade ts-d${i % 4}`}
          x={162 + (i % 3) * 46}
          y={70 + Math.floor(i / 3) * 14}
          width={40}
          height={6}
          rx="3"
          fill={A}
          opacity="0.7"
        />
      ))}
    </g>
  ),
  // A stack of books and a list being ticked off.
  books: () => (
    <g>
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={70 + i * 4}
          y={92 - i * 16}
          width={110 - i * 8}
          height={14}
          rx="3"
          fill={A}
          opacity={0.2 + i * 0.15}
        />
      ))}
      <Card x={210} y={18} w={100} h={90}>
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={222} y={34 + i * 22} width={12} height={12} rx="3" fill="none" stroke={SOFT} />
            <path
              className={`ts-tick ts-d${i}`}
              d={`M224 ${40 + i * 22} l3 3 l6 -7`}
              fill="none"
              stroke={A}
              strokeWidth="2.2"
            />
            <rect x={242} y={37 + i * 22} width={52} height={6} rx="3" fill={SOFT} />
          </g>
        ))}
      </Card>
    </g>
  ),
  // An interview: a clock ticking beside code being written.
  interview: () => (
    <g>
      <circle cx={110} cy={62} r={34} fill={PAPER} stroke={SOFT} strokeWidth="2" />
      <line
        className="ts-spin"
        x1={110}
        y1={62}
        x2={110}
        y2={36}
        stroke={A}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx={110} cy={62} r={3} fill={INK} />
      <Card x={170} y={22} w={140} h={84}>
        <rect
          className="ts-grow"
          x={182}
          y={38}
          width={70}
          height={6}
          rx="3"
          fill={A}
          opacity="0.7"
        />
        <rect className="ts-grow ts-d1" x={194} y={52} width={84} height={6} rx="3" fill={SOFT} />
        <rect className="ts-grow ts-d2" x={194} y={66} width={60} height={6} rx="3" fill={SOFT} />
        <rect className="ts-grow ts-d3" x={182} y={80} width={40} height={6} rx="3" fill={SOFT} />
      </Card>
    </g>
  ),
};
