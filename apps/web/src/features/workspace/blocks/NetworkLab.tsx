import {
  ipToNumber,
  maskOf,
  ping,
  portProblem,
  reached,
  type Block,
  type NetCable,
  type NetDevice,
  type NetPort,
  type Network,
} from "@witness/shared";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { RichText } from "./RichText";

type Props = { block: Extract<Block, { type: "network" }> };
type Kind = NetDevice["kind"];
type Line = { id: number; ok: boolean | null; text: string };

const NAMES: Record<Kind, string> = {
  pc: "Computer",
  server: "Server",
  switch: "Switch",
  router: "Router",
};
const ICONS: Record<Kind, string> = {
  pc: "M-11 -9h22v14h-22zM-5 10h10M0 5v5",
  server: "M-9 -11h18v7h-18zM-9 -1h18v7h-18zM-5 -7.5h.1M-5 2.5h.1",
  switch:
    "M-13 -6h26v12h-26zM-8 -1.500l3.500 -2.500M-8 -1.500l3.500 2.500M-8 -1.500h7M8 1.500l-3.500 -2.500M8 1.500l-3.500 2.500M8 1.500h-7",
  router: "M0 -11a11 11 0 1 0 0 22a11 11 0 1 0 0-22M-6 0h12M3 -3l3 3l-3 3M0 -6v12M-3 3l3 3l3 -3",
};
/** The drawing's own space; every place in the lesson is given in percent of it. */
const [W, H] = [800, 480];
/** Left and right of it, for addresses under the devices at the edge. */
const SIDE = 28;
const at = (device: NetDevice) => ({ x: (device.x / 100) * W, y: (device.y / 100) * H });
const written = (port: NetPort) => (port ? `${port.ip}/${port.prefix}` : "no address");
const portsOf = (device: NetDevice) => Object.entries(device.ports);

const field =
  "h-9 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-2.5 font-mono text-[0.8125rem] outline-none focus:border-ink disabled:opacity-60";
const button =
  "inline-flex h-9 items-center justify-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink disabled:opacity-50";

/**
 * A small network to repair or build: choose a device to set its addresses, send a ping and watch
 * the packet travel. When it doesn't arrive, the lab says where it stopped and why.
 */
export function NetworkLab({ block }: Props) {
  const [network, setNetwork] = useState<Network>(block.network);
  const [picked, setPicked] = useState<string | null>(null);
  const [joining, setJoining] = useState<string | null | false>(false);
  const [log, setLog] = useState<Line[]>([]);
  const [trip, setTrip] = useState<{ id: number; path: string[]; ok: boolean } | null>(null);
  const [showing, setShowing] = useState(false);
  const count = useRef(0);
  const title = useId();
  const shown = showing && block.answer ? block.answer : network;
  const device = shown.devices.find((entry) => entry.id === picked);
  const met = block.goals.map((goal) => reached(network, goal));
  const done = met.every(Boolean);

  const change = (id: string, next: (device: NetDevice) => NetDevice) =>
    setNetwork((all) => ({
      ...all,
      devices: all.devices.map((entry) => (entry.id === id ? next(entry) : entry)),
    }));
  const say = (ok: boolean | null, text: string) => {
    count.current += 1;
    const line = { id: count.current, ok, text };
    setLog((lines) => [line, ...lines].slice(0, 6));
  };
  const send = (from: string, to: string) => {
    const result = ping(shown, from, to);
    const name = (id: string) => shown.devices.find((entry) => entry.id === id)?.label ?? id;
    say(result.ok, `${name(from)} to ${name(to)}: ${result.why}.`);
    setTrip({ id: count.current, path: result.path, ok: result.ok });
  };

  const add = (kind: Kind) => {
    let n = 1;
    while (network.devices.some((entry) => entry.id === `${kind}${n}`)) n += 1;
    const id = `${kind}${n}`;
    setNetwork((all) => ({
      ...all,
      devices: [
        ...all.devices,
        {
          id,
          kind,
          label: `${NAMES[kind]} ${n}`,
          x: 14 + ((all.devices.length * 17) % 74),
          y: 16 + ((all.devices.length * 19) % 62),
          ports: kind === "pc" || kind === "server" ? { eth0: null } : {},
        },
      ],
    }));
    setPicked(id);
  };
  const remove = (id: string) => {
    setNetwork((all) => ({
      devices: all.devices.filter((entry) => entry.id !== id),
      cables: all.cables.filter((cable) => cable.a !== id && cable.b !== id),
    }));
    setPicked(null);
  };
  /** A cable between two devices. A router gets a new port for each. */
  const join = (from: string, to: string) => {
    if (
      from === to ||
      network.cables.some((c) => (c.a === from && c.b === to) || (c.a === to && c.b === from))
    )
      return;
    setNetwork((all) => {
      const devices = all.devices.map((entry) => ({ ...entry, ports: { ...entry.ports } }));
      const portFor = (id: string): string | undefined => {
        const mine = devices.find((entry) => entry.id === id);
        if (mine?.kind !== "router") return undefined;
        let n = 0;
        while (`g${n}` in mine.ports) n += 1;
        mine.ports[`g${n}`] = null;
        return `g${n}`;
      };
      const [aPort, bPort] = [portFor(from), portFor(to)];
      const cable: NetCable = {
        a: from,
        b: to,
        ...(aPort ? { aPort } : {}),
        ...(bPort ? { bPort } : {}),
      };
      return { devices, cables: [...all.cables, cable] };
    });
  };
  const choose = (id: string) => {
    if (joining === false) setPicked(id);
    else if (joining === null) setJoining(id);
    else {
      join(joining, id);
      setJoining(false);
      setPicked(id);
    }
  };
  const reset = () => {
    setNetwork(block.network);
    setPicked(null);
    setLog([]);
    setTrip(null);
    setShowing(false);
    setJoining(false);
  };

  return (
    <section
      aria-labelledby={title}
      className="min-w-0 overflow-hidden rounded-2xl border border-line bg-canvas"
    >
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-3 border-b border-line bg-surface px-4 py-3">
        <div className="min-w-0 flex-1 basis-64">
          <h3 id={title} className="text-[1rem] font-semibold">
            {block.title}
          </h3>
          <p className="mt-0.5 text-[0.875rem] text-pretty text-muted">
            <RichText text={block.prompt} />
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {block.answer && (
            <button
              type="button"
              className={button}
              aria-pressed={showing}
              onClick={() => setShowing((on) => !on)}
            >
              {showing ? "Back to mine" : "One answer"}
            </button>
          )}
          <button type="button" className={button} onClick={reset}>
            Start again
          </button>
        </div>
      </header>

      {block.build && !showing && (
        <div
          role="group"
          aria-label="Add to the network"
          className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5"
        >
          {(Object.keys(NAMES) as Kind[]).map((kind) => (
            <button
              key={kind}
              type="button"
              className={`${button} gap-1.5`}
              disabled={network.devices.length >= 14}
              onClick={() => add(kind)}
            >
              <Icon kind={kind} />
              {NAMES[kind]}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={joining !== false}
            className={`${button} aria-pressed:border-signal aria-pressed:bg-signal-soft`}
            onClick={() => setJoining((on) => (on === false ? null : false))}
          >
            Cable
          </button>
          <span role="status" className="text-[0.8125rem] text-muted">
            {joining === null
              ? "Choose the first device."
              : joining
                ? "Now the second one."
                : "Drag a device to move it."}
          </span>
        </div>
      )}

      <div className="grid min-w-0 @3xl:grid-cols-[minmax(0,1fr)_17rem]">
        <Drawing
          network={shown}
          roomy={Boolean(block.build)}
          picked={joining || picked}
          trip={trip}
          onPick={choose}
          onMove={(id, x, y) => !showing && change(id, (entry) => ({ ...entry, x, y }))}
        />
        <div className="min-w-0 border-t border-line p-4 @3xl:border-t-0 @3xl:border-l">
          {device ? (
            <Settings
              key={device.id}
              device={device}
              locked={showing || Boolean(device.locked)}
              onChange={(next) => change(device.id, () => next)}
              {...(block.build && !showing ? { onRemove: () => remove(device.id) } : {})}
            />
          ) : (
            <p className="text-[0.875rem] text-muted">
              Choose a device in the drawing to see and set its addresses.
            </p>
          )}
        </div>
      </div>

      <div className="grid min-w-0 border-t border-line @3xl:grid-cols-2">
        <Pinger network={shown} log={log} onSend={send} />
        <div className="min-w-0 border-t border-line p-4 @3xl:border-t-0 @3xl:border-l">
          <h4 className="text-[0.875rem] font-semibold">
            {done ? "The network works" : `${met.filter(Boolean).length} of ${met.length} goals`}
          </h4>
          <ul className="mt-2.5 grid gap-2" aria-live="polite">
            {block.goals.map((goal, i) => (
              <li key={goal.label} className="flex min-w-0 gap-2.5 text-[0.875rem]">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full text-[0.6875rem] font-bold ${met[i] ? "bg-success text-on-success" : "border-[1.5px] border-line-strong"}`}
                >
                  {met[i] ? "✓" : ""}
                </span>
                <span className="min-w-0">
                  {goal.label}
                  <span className="sr-only">{met[i] ? ": reached" : ": not yet"}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Icon({ kind }: { kind: Kind }) {
  return (
    <svg aria-hidden="true" viewBox="-15 -14 30 28" className="size-5" fill="none">
      <path d={ICONS[kind]} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function Drawing({
  network,
  roomy,
  picked,
  trip,
  onPick,
  onMove,
}: {
  network: Network;
  /** The whole space, for a network that's still to be built. */
  roomy: boolean;
  picked: string | null;
  trip: { id: number; path: string[]; ok: boolean } | null;
  onPick: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  // Only the part of the space that's used, measured once: it mustn't jump while a device moves.
  const [[top, high]] = useState(() => {
    if (roomy) return [0, H] as const;
    const ys = network.devices.map((device) => at(device).y);
    const from = Math.max(0, Math.min(...ys) - 90);
    return [from, Math.max(240, Math.max(...ys) + 100 - from)] as const;
  });
  const drag = useRef<{ id: string; moved: boolean } | null>(null);
  const packet = useRef<SVGGElement>(null);
  const byId = new Map(network.devices.map((device) => [device.id, device]));
  const places = useRef(byId);
  useEffect(() => {
    places.current = byId;
  });

  // The packet walks the path once; a lost one stays where it stopped and fades.
  useEffect(() => {
    const dot = packet.current;
    if (!dot || !trip || typeof dot.animate !== "function") return;
    const stops = trip.path.flatMap((id) => {
      const device = places.current.get(id);
      return device ? [at(device)] : [];
    });
    if (stops.length < 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const back = trip.ok ? [...stops].reverse().slice(1) : [];
    const all = [...stops, ...back];
    const animation = dot.animate(
      [
        ...all.map(({ x, y }) => ({ transform: `translate(${x}px, ${y}px)`, opacity: 1 })),
        {
          transform: `translate(${all.at(-1)?.x ?? 0}px, ${all.at(-1)?.y ?? 0}px) scale(${trip.ok ? 1 : 2.2})`,
          opacity: 0,
        },
      ],
      { duration: 480 * Math.max(2, all.length), easing: "ease-in-out" },
    );
    return () => animation.cancel();
  }, [trip]);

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
      y: within(((top + ((event.clientY - box.top) / box.height) * high) / H) * 100, 8, 82),
    };
  };

  return (
    <svg
      ref={svg}
      viewBox={`${-SIDE} ${top} ${W + 2 * SIDE} ${high}`}
      role="group"
      aria-label="The network"
      className="net-drawing block h-auto w-full min-w-0"
    >
      {network.cables.map((cable) => {
        const [a, b] = [byId.get(cable.a), byId.get(cable.b)];
        if (!a || !b) return null;
        const [from, to] = [at(a), at(b)];
        const live = [
          [a, cable.aPort],
          [b, cable.bPort],
        ].every(([end, port]) => {
          const device = end as NetDevice;
          return (
            device.kind === "switch" ||
            portProblem(device.ports[(port as string | undefined) ?? "eth0"] ?? null) === null
          );
        });
        const name = (x: number, y: number, port: string) => (
          <text
            x={x}
            y={y}
            textAnchor="middle"
            className="fill-muted font-mono text-[13px] max-sm:text-[17px]"
          >
            {port}
          </text>
        );
        return (
          <g key={`${cable.a}-${cable.b}-${cable.aPort ?? ""}${cable.bPort ?? ""}`}>
            <line
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              strokeWidth="3"
              strokeDasharray={live ? undefined : "7 7"}
              className={live ? "stroke-success/70" : "stroke-line-strong"}
            />
            {cable.aPort &&
              name(
                from.x + (to.x - from.x) * 0.27,
                from.y + (to.y - from.y) * 0.27 - 9,
                cable.aPort,
              )}
            {cable.bPort &&
              name(to.x + (from.x - to.x) * 0.27, to.y + (from.y - to.y) * 0.27 - 9, cable.bPort)}
          </g>
        );
      })}
      <g ref={packet} opacity="0" style={{ transformBox: "view-box" }}>
        <circle r="9" className="fill-signal" />
        <circle r="17" className="fill-signal/25" />
      </g>
      {network.devices.map((device) => {
        const { x, y } = at(device);
        const wrong =
          device.kind !== "switch" &&
          (portsOf(device).length === 0 ||
            portsOf(device).some(([, port]) => portProblem(port) !== null));
        const lines = device.kind === "pc" || device.kind === "server" ? portsOf(device) : [];
        return (
          <g
            key={device.id}
            role="button"
            tabIndex={0}
            aria-pressed={picked === device.id}
            aria-label={`${device.label}, ${NAMES[device.kind].toLowerCase()}${portsOf(device)
              .map(([name, port]) => `, ${name} ${written(port)}`)
              .join("")}`}
            transform={`translate(${x} ${y})`}
            className="net-device cursor-pointer touch-none outline-none"
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              onPick(device.id);
            }}
            onPointerDown={(event) => {
              drag.current = { id: device.id, moved: false };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              const held = drag.current;
              if (held?.id !== device.id) return;
              const to = place(event);
              if (!to) return;
              if (!held.moved && Math.hypot(to.x - device.x, to.y - device.y) < 1.5) return;
              held.moved = true;
              onMove(device.id, to.x, to.y);
            }}
            onPointerUp={() => {
              if (drag.current && !drag.current.moved) onPick(device.id);
              drag.current = null;
            }}
          >
            <rect
              x="-34"
              y="-30"
              width="68"
              height="60"
              rx="16"
              strokeWidth={picked === device.id ? 3.5 : 2}
              className={`fill-canvas ${picked === device.id ? "stroke-signal" : wrong ? "stroke-[#d97706]" : "stroke-ink/70"}`}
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
              {device.label}
            </text>
            {lines.map(([name, port], i) => (
              <text
                key={name}
                y={71 + i * 18}
                textAnchor="middle"
                className={`font-mono text-[14px] max-sm:text-[17px] ${port ? "fill-muted" : "fill-signal"}`}
              >
                {written(port)}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** One device's addresses. What's typed counts at once; a mistake is named under its field. */
function Settings({
  device,
  locked,
  onChange,
  onRemove,
}: {
  device: NetDevice;
  locked: boolean;
  onChange: (next: NetDevice) => void;
  onRemove?: () => void;
}) {
  const ends = device.kind === "pc" || device.kind === "server";
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="min-w-0 truncate text-[0.9375rem] font-semibold">{device.label}</h4>
        <span className="shrink-0 text-[0.75rem] text-muted">
          {locked ? "Can't be changed" : NAMES[device.kind]}
        </span>
      </div>
      {device.kind === "switch" && (
        <p className="text-[0.875rem] text-pretty text-muted">
          A switch joins devices of one network and needs no address: it learns which device is
          behind which port.
        </p>
      )}
      {portsOf(device).map(([name, port]) => (
        <PortField
          key={name}
          name={ends ? "Address" : `Port ${name}`}
          port={port}
          locked={locked}
          onChange={(next) => onChange({ ...device, ports: { ...device.ports, [name]: next } })}
        />
      ))}
      {device.kind === "router" && portsOf(device).length === 0 && (
        <p className="text-[0.875rem] text-muted">Join it to something: each cable gets a port.</p>
      )}
      {ends && (
        <label className="grid gap-1 text-[0.8125rem] font-medium">
          Default gateway
          <input
            className={field}
            value={device.gateway ?? ""}
            disabled={locked}
            placeholder="192.168.1.1"
            spellCheck={false}
            onChange={(event) => {
              onChange({ ...device, gateway: event.currentTarget.value.trim() });
            }}
          />
          {device.gateway && ipToNumber(device.gateway) === null && (
            <span className="font-normal text-signal">Four numbers from 0 to 255</span>
          )}
        </label>
      )}
      {device.kind === "router" && portsOf(device).length > 0 && (
        <Routes device={device} locked={locked} onChange={onChange} />
      )}
      {onRemove && !locked && (
        <button type="button" className={button} onClick={onRemove}>
          Remove this {NAMES[device.kind].toLowerCase()}
        </button>
      )}
    </div>
  );
}

function PortField({
  name,
  port,
  locked,
  onChange,
}: {
  name: string;
  port: NetPort;
  locked: boolean;
  onChange: (next: NetPort) => void;
}) {
  const [ip, setIp] = useState(port?.ip ?? "");
  const [prefix, setPrefix] = useState(String(port?.prefix ?? 24));
  const keep = (nextIp: string, nextPrefix: string) =>
    onChange(nextIp.trim() ? { ip: nextIp.trim(), prefix: Number(nextPrefix) || 0 } : null);
  const problem = ip.trim() ? portProblem({ ip: ip.trim(), prefix: Number(prefix) || 0 }) : null;
  return (
    <fieldset className="grid min-w-0 gap-1">
      <legend className="mb-1 text-[0.8125rem] font-medium">{name}</legend>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_3.5rem] items-center gap-1.5">
        <input
          aria-label={`${name}: IP address`}
          className={field}
          value={locked ? (port?.ip ?? "") : ip}
          disabled={locked}
          placeholder="192.168.1.10"
          spellCheck={false}
          onChange={(event) => {
            setIp(event.currentTarget.value);
            keep(event.currentTarget.value, prefix);
          }}
        />
        <span aria-hidden="true" className="text-muted">
          /
        </span>
        <input
          aria-label={`${name}: prefix length`}
          className={field}
          inputMode="numeric"
          value={locked ? String(port?.prefix ?? "") : prefix}
          disabled={locked}
          onChange={(event) => {
            const next = event.currentTarget.value.replace(/\D/g, "").slice(0, 2);
            setPrefix(next);
            keep(ip, next);
          }}
        />
      </div>
      <p className={`text-[0.75rem] ${problem ? "text-signal" : "text-muted"}`}>
        {problem ??
          (Number(prefix) >= 1 && Number(prefix) <= 30 ? `Mask ${maskOf(Number(prefix))}` : "")}
      </p>
    </fieldset>
  );
}

function Routes({
  device,
  locked,
  onChange,
}: {
  device: NetDevice;
  locked: boolean;
  onChange: (next: NetDevice) => void;
}) {
  const [to, setTo] = useState("");
  const [via, setVia] = useState("");
  const routes = device.routes ?? [];
  const [network = "", prefix = ""] = to.split("/");
  const good =
    ipToNumber(network) !== null &&
    /^\d{1,2}$/.test(prefix) &&
    Number(prefix) <= 30 &&
    ipToNumber(via) !== null;
  return (
    <div className="grid min-w-0 gap-2">
      <p className="text-[0.8125rem] font-medium">Routes to other networks</p>
      <ul className="grid gap-1.5">
        {routes.map((route, i) => (
          <li
            key={`${route.network}/${route.prefix} ${route.via}`}
            className="flex min-w-0 items-center justify-between gap-2 rounded-lg bg-surface px-2.5 py-1.5 font-mono text-[0.75rem]"
          >
            <span className="min-w-0 break-all">
              {route.network}/{route.prefix} via {route.via}
            </span>
            {!locked && (
              <button
                type="button"
                aria-label={`Remove the route to ${route.network}`}
                className="shrink-0 px-1 text-muted hover:text-signal"
                onClick={() => onChange({ ...device, routes: routes.filter((_, at) => at !== i) })}
              >
                ✕
              </button>
            )}
          </li>
        ))}
        {routes.length === 0 && <li className="text-[0.8125rem] text-muted">None yet.</li>}
      </ul>
      {!locked && (
        <form
          className="grid gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!good) return;
            onChange({ ...device, routes: [...routes, { network, prefix: Number(prefix), via }] });
            setTo("");
            setVia("");
          }}
        >
          <input
            aria-label="Network to reach"
            className={field}
            value={to}
            placeholder="10.0.0.0/8"
            spellCheck={false}
            onChange={(event) => setTo(event.currentTarget.value.trim())}
          />
          <input
            aria-label="Next router"
            className={field}
            value={via}
            placeholder="via 172.16.0.2"
            spellCheck={false}
            onChange={(event) => setVia(event.currentTarget.value.replace(/^via\s+/, "").trim())}
          />
          <button type="submit" className={button} disabled={!good}>
            Add the route
          </button>
        </form>
      )}
    </div>
  );
}

function Pinger({
  network,
  log,
  onSend,
}: {
  network: Network;
  log: readonly Line[];
  onSend: (from: string, to: string) => void;
}) {
  const ends = network.devices.filter((device) => device.kind !== "switch");
  const [from, setFrom] = useState(ends[0]?.id ?? "");
  const [to, setTo] = useState(ends.at(-1)?.id ?? "");
  const known = (id: string, fallback: string) =>
    ends.some((device) => device.id === id) ? id : fallback;
  const [a, b] = [known(from, ends[0]?.id ?? ""), known(to, ends.at(-1)?.id ?? "")];
  const pick = (label: string, value: string, set: (id: string) => void) => (
    <label className="grid min-w-0 gap-1 text-[0.8125rem] font-medium">
      {label}
      <select
        className={`${field} font-sans`}
        value={value}
        onChange={(event) => set(event.currentTarget.value)}
      >
        {ends.map((device) => (
          <option key={device.id} value={device.id}>
            {device.label}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="min-w-0 p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
        {pick("Ping from", a, setFrom)}
        {pick("to", b, setTo)}
        <button
          type="button"
          disabled={!a || !b || a === b}
          onClick={() => onSend(a, b)}
          className="h-9 rounded-lg bg-ink px-4 text-[0.8125rem] font-semibold text-canvas disabled:opacity-50"
        >
          Send
        </button>
      </div>
      <ul className="mt-3 grid gap-1.5" aria-live="polite">
        {log.map((line) => (
          <li
            key={line.id}
            className={`rounded-lg border-l-3 bg-surface px-3 py-2 text-[0.8125rem] text-pretty ${line.ok ? "border-success" : "border-signal"}`}
          >
            {line.text}
          </li>
        ))}
        {log.length === 0 && (
          <li className="text-[0.8125rem] text-muted">
            Send a ping. If it gets lost, you&apos;ll read here where and why.
          </li>
        )}
      </ul>
    </div>
  );
}
