import { portProblem, type NetDevice, type NetPort, type Network } from "@witness/shared";
import { switchPorts, type NetStep } from "@witness/shared/netlab";
import { useEffect, useRef, type PointerEvent } from "react";
import {
  at,
  H,
  ICONS,
  NAMES,
  portsOf,
  SIDE,
  W,
  written,
} from "@/features/workspace/blocks/net-shape";
import { prefersReducedMotion } from "@/lib/motion";

const WAVE = 850;
const VLAN_TONES = ["#2563eb", "#7c3aed", "#0f766e", "#b45309", "#be185d"];
const toneOf = (vlan: number) => VLAN_TONES[Math.floor(vlan / 10) % VLAN_TONES.length];

/** The network, drawn: devices to drag and choose, cables, and an envelope for what moves now. */
export function NetDrawing({
  network,
  picked,
  joining,
  step,
  onPick,
  onMove,
}: {
  network: Network;
  picked: string | null;
  /** The first end of a new cable, while the second is chosen. */
  joining: string | null;
  step: NetStep | undefined;
  onPick: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; moved: boolean } | null>(null);
  const byId = new Map(network.devices.map((device) => [device.id, device]));
  const place = (event: PointerEvent<SVGGElement>) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box?.width) return null;
    const within = (value: number, low: number, high: number) =>
      Math.round(Math.min(high, Math.max(low, value)) * 10) / 10;
    return {
      x: within(
        ((((event.clientX - box.left) / box.width) * (W + 2 * SIDE) - SIDE) / W) * 100,
        6,
        94,
      ),
      y: within(((event.clientY - box.top) / box.height) * 100, 8, 82),
    };
  };
  const live = new Set(
    step?.moves.flatMap((move) => [`${move.from}|${move.to}`, `${move.to}|${move.from}`]),
  );
  /** Which switch port a cable is in, by the switch and the device at the other end. */
  const portNames = new Map(
    network.devices
      .filter((device) => device.kind === "switch")
      .flatMap((device) =>
        switchPorts(network, device.id).map((port) => [`${device.id}|${port.other}`, port.name]),
      ),
  );
  return (
    <svg
      ref={svg}
      viewBox={`${String(-SIDE)} 0 ${String(W + 2 * SIDE)} ${String(H)}`}
      role="group"
      aria-label="The network"
      className="net-drawing block h-auto w-full max-sm:min-w-[35rem]"
    >
      {network.cables.map((cable) => {
        const [a, b] = [byId.get(cable.a), byId.get(cable.b)];
        if (!a || !b) return null;
        const [from, to] = [at(a), at(b)];
        const ready = [[a, cable.aPort] as const, [b, cable.bPort] as const].every(
          ([device, port]) =>
            device.kind === "switch" || portProblem(device.ports[port ?? "eth0"] ?? null) === null,
        );
        const trunk = a.kind === "switch" && b.kind === "switch";
        const on = live.has(`${a.id}|${b.id}`);
        const names = [
          { near: from, far: to, name: cable.aPort ?? portNames.get(`${a.id}|${b.id}`) },
          { near: to, far: from, name: cable.bPort ?? portNames.get(`${b.id}|${a.id}`) },
        ];
        const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
        return (
          <g key={`${cable.a}-${cable.b}`}>
            <line
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              strokeWidth={on ? 7 : 3}
              strokeLinecap="round"
              strokeDasharray={ready || on ? undefined : "7 7"}
              className={
                on ? "stroke-signal/60" : ready ? "stroke-success/70" : "stroke-line-strong"
              }
            />
            {names.map(
              ({ near, far, name }, i) =>
                name && (
                  <text
                    key={i}
                    x={near.x + (far.x - near.x) * 0.3}
                    y={near.y + (far.y - near.y) * 0.3 - 9}
                    textAnchor="middle"
                    className="fill-muted font-mono text-[13px] max-sm:text-[17px]"
                  >
                    {name}
                  </text>
                ),
            )}
            {(trunk || cable.vlan !== undefined) && (
              <text
                x={middle.x}
                y={middle.y + 5}
                textAnchor="middle"
                className="text-[14px] font-semibold max-sm:text-[18px]"
                style={{ fill: trunk ? "var(--muted)" : toneOf(cable.vlan ?? 1) }}
              >
                {trunk ? "trunk" : `VLAN ${String(cable.vlan)}`}
              </text>
            )}
          </g>
        );
      })}
      {network.devices.map((device) => (
        <Device
          key={device.id}
          device={device}
          picked={picked === device.id || joining === device.id}
          now={step?.at === device.id ? step.tone : undefined}
          onPick={() => onPick(device.id)}
          handlers={{
            onPointerDown: (event) => {
              drag.current = { id: device.id, moved: false };
              event.currentTarget.setPointerCapture(event.pointerId);
            },
            onPointerMove: (event) => {
              const held = drag.current;
              if (held?.id !== device.id) return;
              const to = place(event);
              if (!to) return;
              if (!held.moved && Math.hypot(to.x - device.x, to.y - device.y) < 1.5) return;
              held.moved = true;
              onMove(device.id, to.x, to.y);
            },
            onPointerUp: () => {
              if (drag.current && !drag.current.moved) onPick(device.id);
              drag.current = null;
            },
          }}
        />
      ))}
      {step?.moves.map((move) => {
        const [from, to] = [byId.get(move.from), byId.get(move.to)];
        return from && to ? (
          <Envelope
            key={`${move.from}-${move.to}-${step.title}`}
            from={at(from)}
            to={at(to)}
            wave={move.wave}
            asks={step.tone === "ask"}
          />
        ) : null;
      })}
    </svg>
  );
}

const shown = (device: NetDevice, [name, port]: [string, NetPort]) =>
  `${device.kind === "router" ? `${name} ` : ""}${written(port)}`;

type Handlers = {
  onPointerDown: (event: PointerEvent<SVGGElement>) => void;
  onPointerMove: (event: PointerEvent<SVGGElement>) => void;
  onPointerUp: () => void;
};
function Device({
  device,
  picked,
  now,
  onPick,
  handlers,
}: {
  device: NetDevice;
  picked: boolean;
  now: NetStep["tone"] | undefined;
  onPick: () => void;
  handlers: Handlers;
}) {
  const { x, y } = at(device);
  const ports = portsOf(device);
  const wrong =
    device.kind !== "switch" &&
    (ports.length === 0 || ports.some(([, port]) => portProblem(port) !== null));
  const lines = device.kind === "switch" ? [] : ports;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={picked}
      // What stands in the drawing comes first, word for word, then what it is.
      aria-label={`${[device.label, ...lines.map((line) => shown(device, line))].join(" ")}, ${NAMES[device.kind].toLowerCase()}`}
      transform={`translate(${String(x)} ${String(y)})`}
      className="net-device cursor-pointer touch-none outline-none"
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onPick();
      }}
      {...handlers}
    >
      <rect
        x="-46"
        y="-36"
        width="92"
        height={92 + (device.kind === "router" ? 0 : lines.length * 17)}
        className="net-touch"
        fill="transparent"
      />
      {now && (
        <rect
          x="-43"
          y="-39"
          width="86"
          height="78"
          rx="23"
          className={`net-now ${now === "bad" ? "fill-[#dc2626]/20" : now === "good" ? "fill-success/25" : "fill-signal/25"}`}
        />
      )}
      <rect
        x="-34"
        y="-30"
        width="68"
        height="60"
        rx="16"
        strokeWidth={picked ? 3.5 : 2}
        className={`fill-canvas ${picked ? "stroke-signal" : wrong ? "stroke-[#d97706]" : "stroke-ink/70"}`}
      />
      <path
        d={ICONS[device.kind]}
        transform="scale(1.55)"
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-ink"
      />
      <text
        y="50"
        textAnchor="middle"
        className="fill-ink text-[16px] font-semibold max-sm:text-[21px]"
      >
        {device.label}{" "}
      </text>
      {lines.map(([name, port], i) => (
        <text
          key={name}
          y={device.kind === "router" ? -42 - (lines.length - 1 - i) * 17 : 70 + i * 17}
          textAnchor="middle"
          className={`font-mono text-[13px] max-sm:text-[16px] ${port ? "fill-muted" : "fill-signal"}`}
        >
          {shown(device, [name, port])}{" "}
        </text>
      ))}
    </g>
  );
}

/** What travels: it waits for its turn, moves along the cable and stays at the other end. */
function Envelope({
  from,
  to,
  wave,
  asks,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  wave: number;
  asks: boolean;
}) {
  const box = useRef<SVGGElement>(null);
  const start = useRef(from);
  // Stops just before the device, so its picture and its name can still be read.
  const long = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const near = Math.max(0, 1 - (from.y > to.y + 20 ? 78 : 52) / long);
  const end = { x: from.x + (to.x - from.x) * near, y: from.y + (to.y - from.y) * near };
  const target = useRef(end);
  useEffect(() => {
    const element = box.current;
    if (!element || typeof element.animate !== "function" || prefersReducedMotion()) return;
    const [a, b] = [start.current, target.current];
    const animation = element.animate(
      [
        { transform: `translate(${String(a.x)}px, ${String(a.y)}px)`, opacity: 0 },
        { transform: `translate(${String(a.x)}px, ${String(a.y)}px)`, opacity: 1, offset: 0.08 },
        { transform: `translate(${String(b.x)}px, ${String(b.y)}px)`, opacity: 1 },
      ],
      { duration: WAVE * 1.3, delay: wave * WAVE, easing: "ease-in-out", fill: "backwards" },
    );
    return () => animation.cancel();
  }, [wave]);
  return (
    <g ref={box} transform={`translate(${String(end.x)} ${String(end.y)})`} pointerEvents="none">
      <rect
        x="-15"
        y="-10.500"
        width="30"
        height="21"
        rx="4"
        strokeWidth="2"
        className={asks ? "fill-[#facc15] stroke-[#713f12]" : "fill-signal stroke-canvas"}
      />
      <path
        d="M-13 -8L0 2L13 -8"
        fill="none"
        strokeWidth="2"
        className={asks ? "stroke-[#713f12]" : "stroke-canvas"}
      />
    </g>
  );
}
