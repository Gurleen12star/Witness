import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { WORDMARK } from "@/components/layout/wordmark";
import { Section } from "@/components/landing/Section";
import { integrations } from "@/content/landing";
import { CENTRE, ICONS, NODE_HEIGHT, VIEW, nodes, type DiagramNode, type Group } from "./diagram";

const CYCLE_MS = 4200;
const REDUCED = "(prefers-reduced-motion: reduce)";

const GROUP_TONE: Record<Group, string> = {
  code: "fill-code-function",
  ai: "fill-code-keyword",
  labs: "fill-code-type",
  ship: "fill-success",
};

function subscribeMotion(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const prefersStill = () =>
  typeof window.matchMedia === "function" && window.matchMedia(REDUCED).matches;

/**
 * Where Witness sits in a student's day: the editors, AI tools and labs it listens to, and the
 * places it sends finished work. A four-step workflow plays through the diagram, lighting the
 * tools and paths involved, with pulses travelling along the active connections. Visitors can
 * pick a step; once they do, it stops playing by itself.
 */
export function Integrations() {
  const steps = integrations.workflow;
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const still = useSyncExternalStore(subscribeMotion, prefersStill, () => true);
  const ref = useRef<HTMLDivElement>(null);
  const step = steps[active] ?? steps[0];
  const lit = new Set<string>(step.nodes);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
      {
        threshold: 0.3,
      },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (still || chosen || paused || !visible) return;
    const timer = window.setInterval(() => setActive((i) => (i + 1) % steps.length), CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [still, chosen, paused, visible, steps.length]);

  function choose(index: number) {
    setActive(index);
    setChosen(true);
  }

  return (
    <Section id="integrations" title={integrations.title} lead={integrations.lead}>
      <div
        ref={ref}
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="overflow-hidden rounded-2xl border border-line bg-canvas/95"
      >
        <div className="hidden border-b border-line lg:block">
          <Diagram lit={lit} animate={!still} />
        </div>

        <ol className="grid lg:grid-cols-4" aria-label="How Witness fits your workflow">
          {steps.map((item, index) => {
            const isActive = index === active;
            return (
              <li
                key={item.id}
                className="border-line not-last:border-b lg:not-last:border-r lg:not-last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => choose(index)}
                  aria-pressed={isActive}
                  className={`relative flex h-full w-full flex-col gap-2 p-5 text-left transition-colors ${
                    isActive ? "bg-signal/[0.07]" : "hover:bg-surface"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-0.5 origin-left bg-signal transition-transform duration-500 ${
                      isActive ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                  <span className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[0.8125rem] font-semibold ${
                        isActive
                          ? "bg-signal text-on-signal"
                          : "border border-line-strong text-muted"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="text-[1rem] font-semibold text-ink">{item.name}</span>
                  </span>
                  <span
                    className={`text-[0.875rem] text-muted ${isActive ? "block" : "hidden lg:block"}`}
                  >
                    {item.detail}
                  </span>
                  <span className="flex flex-wrap gap-1.5 lg:hidden">
                    {nodes
                      .filter((node) => (item.nodes as readonly string[]).includes(node.id))
                      .map((node) => (
                        <span
                          key={node.id}
                          className="rounded-full border border-line-strong px-2.5 py-0.5 text-[0.75rem] text-ink"
                        >
                          {node.label}
                        </span>
                      ))}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </Section>
  );
}

function Diagram({ lit, animate }: { lit: ReadonlySet<string>; animate: boolean }) {
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      className="block h-auto w-full"
      role="img"
      aria-label="Witness in the middle, connected to VS Code, Jupyter, the terminal, your AI assistant and college labs, and sending work to GitHub and a proof page."
    >
      <defs>
        <pattern id="int-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" className="stroke-line" strokeWidth="0.6" />
        </pattern>
        <radialGradient id="int-fade" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="white" stopOpacity="1" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="int-grid-mask">
          <rect width={VIEW.width} height={VIEW.height} fill="url(#int-fade)" />
        </mask>
        <filter id="int-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      <rect
        width={VIEW.width}
        height={VIEW.height}
        fill="url(#int-grid)"
        mask="url(#int-grid-mask)"
      />

      <text x="165" y="122" textAnchor="middle" className="fill-muted text-[13px]">
        Where you code
      </text>
      <text x="835" y="152" textAnchor="middle" className="fill-muted text-[13px]">
        Where your work goes
      </text>

      {nodes.map((node) => (
        <Edge key={`e-${node.id}`} node={node} on={lit.has(node.id)} animate={animate} />
      ))}

      {/* Witness, in the middle. */}
      <rect
        x={CENTRE.x - CENTRE.width / 2}
        y={CENTRE.y - CENTRE.height / 2}
        width={CENTRE.width}
        height={CENTRE.height}
        rx="16"
        className="fill-signal/40"
        filter="url(#int-glow)"
      />
      <rect
        x={CENTRE.x - CENTRE.width / 2}
        y={CENTRE.y - CENTRE.height / 2}
        width={CENTRE.width}
        height={CENTRE.height}
        rx="16"
        className="fill-canvas stroke-signal"
        strokeWidth="1.5"
      />
      <svg
        x={CENTRE.x - 62}
        y={CENTRE.y - 12}
        width="124"
        height="24"
        viewBox={WORDMARK.viewBox}
        className="text-ink"
      >
        <path
          d={WORDMARK.path}
          fill="currentColor"
          stroke="currentColor"
          strokeWidth={WORDMARK.stroke}
        />
        <circle
          cx={WORDMARK.dot.cx}
          cy={WORDMARK.dot.cy}
          r={WORDMARK.dot.r}
          className="fill-signal"
        />
      </svg>

      {nodes.map((node) => (
        <Node key={node.id} node={node} on={lit.has(node.id)} />
      ))}
    </svg>
  );
}

function Edge({ node, on, animate }: { node: DiagramNode; on: boolean; animate: boolean }) {
  return (
    <g>
      <path
        d={node.edge}
        fill="none"
        strokeWidth={on ? 2 : 1.2}
        className={`transition-[stroke] duration-500 ${on ? "stroke-signal" : "stroke-line-strong"}`}
      />
      {on &&
        animate &&
        [0, 0.55].map((delay) => (
          <circle key={delay} r="4" className="fill-signal">
            <animateMotion
              dur="1.6s"
              begin={`${delay}s`}
              repeatCount="indefinite"
              path={node.edge}
              calcMode="linear"
            />
          </circle>
        ))}
    </g>
  );
}

function Node({ node, on }: { node: DiagramNode; on: boolean }) {
  const left = node.x - node.width / 2;
  const top = node.y - NODE_HEIGHT / 2;
  return (
    <g>
      <rect
        x={left}
        y={top}
        width={node.width}
        height={NODE_HEIGHT}
        rx="12"
        strokeWidth={on ? 1.5 : 1}
        className={`transition-[fill,stroke] duration-500 ${
          on ? "fill-surface stroke-signal" : "fill-surface stroke-line"
        }`}
      />
      <rect
        x={left + 12}
        y={node.y - 15}
        width="30"
        height="30"
        rx="8"
        className={GROUP_TONE[node.group]}
      />
      <svg x={left + 17} y={node.y - 10} width="20" height="20" viewBox="0 0 24 24">
        <path
          d={ICONS[node.icon]}
          fill="none"
          className="stroke-canvas"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <text x={left + 54} y={node.y - 3} className="fill-ink text-[15px] font-semibold">
        {node.label}
      </text>
      <text x={left + 54} y={node.y + 15} className="fill-muted text-[12px]">
        {node.sub}
      </text>
    </g>
  );
}
