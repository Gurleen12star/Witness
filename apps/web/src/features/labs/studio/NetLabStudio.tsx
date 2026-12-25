import {
  addDevice,
  changeDevice,
  deviceIn,
  joinDevices,
  NEW_SESSION,
  noTables,
  promptOf,
  removeDevice,
  settle,
  type NetSession,
  type NetStep,
  type NetTrace,
} from "@witness/shared/netlab";
import { useEffect, useState, type ReactNode } from "react";
import { ICONS, NAMES, type Kind } from "@/features/workspace/blocks/net-shape";
import { readNote, writeNote } from "@/lib/notebook";
import type { Said } from "./Console";
import { Guide } from "./Guide";
import { NET_LABS, type LabWorld } from "./net/net-labs";
import { DevicePanel, type Panel } from "./net/DevicePanel";
import { NetDrawing } from "./net/NetDrawing";
import { EMPTY_WORLD, playLine, startOf, typeOn } from "./net/world";
import { labProgress } from "./progress";
import { useWalk } from "./use-walk";
import { Walk } from "./Walk";

const FREE = "free";
const FREE_KEY = "witness-netlab-free";
const progress = labProgress("witness-netlab");

/** The network a student built, as it was left. */
function freeWorld(): LabWorld {
  try {
    const kept = JSON.parse(readNote(FREE_KEY) ?? "null") as LabWorld["network"] | null;
    if (kept && Array.isArray(kept.devices) && Array.isArray(kept.cables))
      return { ...EMPTY_WORLD, network: kept };
  } catch {
    // Nothing readable was kept: begin with a small office.
  }
  return startOf(NET_LABS[1]?.start.concat("cable pc1 sw1", "cable pc2 sw1") ?? []);
}

/** A desk for networks: guided labs, or build whatever you like. */
export function NetLabStudio() {
  const [id, setId] = useState(() => progress.last() ?? NET_LABS[0]?.id ?? FREE);
  const [attempt, setAttempt] = useState(0);
  const [done, setDone] = useState(progress.done);
  const at = NET_LABS.findIndex((lab) => lab.id === id);
  const open = (next: string) => {
    setId(next);
    progress.open(next);
    setAttempt((n) => n + 1);
  };
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <label className="flex min-w-0 flex-1 basis-72 items-center gap-2 text-[0.9375rem] font-medium">
          <span className="shrink-0">Lab</span>
          <select
            value={at < 0 ? FREE : id}
            onChange={(event) => open(event.currentTarget.value)}
            className="h-11 w-full max-w-md min-w-0 rounded-lg border border-line-strong bg-canvas px-3"
          >
            {NET_LABS.map((lab, i) => (
              <option key={lab.id} value={lab.id}>
                {done.has(lab.id) ? "✓ " : ""}
                {i + 1}. {lab.title}
              </option>
            ))}
            <option value={FREE}>Build your own network</option>
          </select>
        </label>
        <p className="text-[0.875rem] text-muted">
          {NET_LABS.filter((lab) => done.has(lab.id)).length} of {NET_LABS.length} labs finished
        </p>
        <button
          type="button"
          onClick={() => {
            if (at < 0) writeNote(FREE_KEY, "null");
            setAttempt((n) => n + 1);
          }}
          className="ml-auto h-10 rounded-lg border border-line-strong px-4 text-[0.875rem] font-medium hover:border-ink"
        >
          Start again
        </button>
      </div>
      <Desk
        key={`${id}-${String(attempt)}`}
        at={at}
        onFinished={(lab) => setDone(progress.finish(lab))}
        onNext={NET_LABS[at + 1] ? () => open(NET_LABS[at + 1]?.id ?? FREE) : undefined}
      />
    </div>
  );
}

type Trip = { id: number; trace: NetTrace; page: string | null };

function Desk({
  at,
  onFinished,
  onNext,
}: {
  at: number;
  onFinished: (id: string) => void;
  onNext: (() => void) | undefined;
}) {
  const lab = NET_LABS[at];
  const [world, setWorld] = useState<LabWorld>(() => (lab ? startOf(lab.start) : freeWorld()));
  const [reached, setReached] = useState(0);
  const [picked, setPicked] = useState<string | null>(world.network.devices[0]?.id ?? null);
  const [panel, setPanel] = useState<Panel>("settings");
  const [cable, setCable] = useState<string | null | false>(false);
  const [note, setNote] = useState<string | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [now, setNow] = useState<NetStep | undefined>(undefined);
  const [sessions, setSessions] = useState<Record<string, NetSession>>({});
  const [screens, setScreens] = useState<Record<string, Said[]>>({});

  /** Takes a new state of the network, and ticks off the steps it fulfils. */
  const commit = (next: LabWorld) => {
    setWorld(next);
    if (!lab) {
      writeNote(FREE_KEY, JSON.stringify(next.network));
      return;
    }
    let step = reached;
    while (step < lab.steps.length && lab.steps[step]?.done(next)) step += 1;
    if (step === reached) return;
    setReached(step);
    if (step === lab.steps.length) onFinished(lab.id);
  };
  /** A change by hand. What devices learned belongs to the old network, so it's forgotten. */
  const rebuild = (changed: LabWorld["network"]) => {
    const network = settle(changed);
    setTrip(null);
    setNow(undefined);
    commit({ ...world, network, tables: noTables() });
  };
  const show = (trace: NetTrace | undefined, page: string | null | undefined) => {
    if (!trace?.steps.length) return;
    setTrip((old) => ({ id: (old?.id ?? 0) + 1, trace, page: page ?? null }));
    setNow(trace.steps[0]);
  };
  const say = (device: string, rows: { prompt: string; line: string; output: string }[]) =>
    setScreens((all) => {
      const old = all[device] ?? [];
      const from = (old.at(-1)?.id ?? 0) + 1;
      return {
        ...all,
        [device]: [...old, ...rows.map((row, i) => ({ id: from + i, ...row }))].slice(-80),
      };
    });
  const run = (id: string, line: string) => {
    const device = deviceIn(world.network, id);
    if (!device) return;
    const session = sessions[id] ?? NEW_SESSION;
    const reply = typeOn(world, id, session, line);
    say(id, [{ prompt: promptOf(device, session), line, output: reply.output }]);
    setSessions((all) => ({ ...all, [id]: reply.session }));
    show(reply.trace, reply.page);
    commit(reply.world);
  };
  const doStep = (step: number) => {
    let next = world;
    let last: { trace?: NetTrace | undefined; page?: string | null | undefined } = {};
    for (const line of lab?.steps[step]?.how ?? []) {
      const reply = playLine(next, line);
      next = reply.world;
      if (reply.device) {
        const device = deviceIn(next.network, reply.device);
        const id = reply.device;
        if (device)
          say(
            id,
            reply.typed.map((row) => ({ prompt: promptOf(device, NEW_SESSION), ...row })),
          );
        setPicked(id);
        setPanel("console");
      }
      if (reply.trace) last = reply;
    }
    if (last.trace) show(last.trace, last.page);
    else {
      setTrip(null);
      setNow(undefined);
    }
    commit(next);
  };
  const choose = (id: string) => {
    if (cable === false) setPicked(id);
    else if (cable === null) setCable(id);
    else {
      const joined = joinDevices(world.network, cable, id);
      if (typeof joined === "string") setNote(joined);
      else {
        setNote(null);
        rebuild(joined);
      }
      setCable(false);
      setPicked(id);
    }
  };
  const add = (kind: Kind) => {
    const made = addDevice(world.network, kind);
    rebuild(made.network);
    setPicked(made.id);
    setPanel("settings");
  };
  const device = picked ? deviceIn(world.network, picked) : undefined;
  const tables = trip && now ? now.tables : world.tables;

  return (
    <div
      className={`grid min-w-0 gap-4 lg:items-start xl:gap-5 ${lab ? "lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[23rem_minmax(0,1fr)]" : ""}`}
    >
      {lab && (
        <Guide
          number={at + 1}
          title={lab.title}
          aim={lab.aim}
          theory={lab.theory}
          steps={lab.steps}
          at={reached}
          viva={lab.viva}
          onDo={doStep}
          onNext={onNext}
        />
      )}
      <div className="grid min-w-0 gap-4">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-canvas">
          <div
            role="group"
            aria-label="Add to the network"
            className="flex min-w-0 flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2.5"
          >
            {(Object.keys(NAMES) as Kind[]).map((kind) => (
              <Tool
                key={kind}
                disabled={world.network.devices.length >= 16}
                onClick={() => add(kind)}
              >
                <svg aria-hidden="true" viewBox="-15 -14 30 28" className="size-5" fill="none">
                  <path
                    d={ICONS[kind]}
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
                {NAMES[kind]}
              </Tool>
            ))}
            <Tool
              on={cable !== false}
              onClick={() => {
                setNote(null);
                setCable((on) => (on === false ? null : false));
              }}
            >
              Cable
            </Tool>
            <span role="status" className="min-w-0 text-[0.8125rem] text-pretty text-muted">
              {note ??
                (cable === null
                  ? "Choose the first device."
                  : cable
                    ? "Now the second one."
                    : "Drag to move, click to set up.")}
            </span>
          </div>
          <div
            role="group"
            aria-label="The drawing"
            // On a phone it scrolls sideways, so it has to be reachable without a finger.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            className="overflow-x-auto"
          >
            <NetDrawing
              network={world.network}
              picked={picked}
              joining={cable || null}
              step={trip ? now : undefined}
              onPick={choose}
              onMove={(id, x, y) => {
                const network = changeDevice(world.network, id, (one) => ({ ...one, x, y }));
                setWorld({ ...world, network });
                if (!lab) writeNote(FREE_KEY, JSON.stringify(network));
              }}
            />
          </div>
        </div>
        {trip && <Trace key={trip.id} trip={trip} onStep={setNow} />}
        {device && (
          <DevicePanel
            key={device.id}
            device={device}
            world={world}
            tables={tables}
            panel={panel}
            onPanel={setPanel}
            session={sessions[device.id] ?? NEW_SESSION}
            screen={screens[device.id] ?? []}
            onRun={(line) => run(device.id, line)}
            onChange={(next) => rebuild(changeDevice(world.network, device.id, () => next))}
            onNetwork={rebuild}
            onRemove={() => {
              rebuild(removeDevice(world.network, device.id));
              setPicked(null);
            }}
          />
        )}
      </div>
    </div>
  );
}

function Tool({
  children,
  onClick,
  on,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  on?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      {...(on === undefined ? {} : { "aria-pressed": on })}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-canvas px-2.5 text-[0.8125rem] font-medium transition-colors hover:border-ink disabled:opacity-50 aria-pressed:border-signal aria-pressed:bg-signal-soft"
    >
      {children}
    </button>
  );
}

/** One journey of a packet: the walk, and what's on the cable at each step. */
function Trace({ trip, onStep }: { trip: Trip; onStep: (step: NetStep | undefined) => void }) {
  const { steps } = trip.trace;
  const walk = useWalk(steps);
  const step = steps[walk.at];
  // The drawing above shows the same step.
  useEffect(() => onStep(step), [step, onStep]);
  return (
    <Walk walk={walk} steps={steps} label="The journey, step by step">
      {step?.frame && (
        <div className="mt-3 min-w-0 rounded-xl border-2 border-[#b45309]/50 p-2.5 text-[0.8125rem] dark:border-[#f59e0b]/50">
          <p className="flex min-w-0 flex-wrap justify-between gap-x-3">
            <span className="font-semibold">Frame, layer 2</span>
            <span className="font-mono break-all">
              {step.frame.from} → {step.frame.to}
            </span>
          </p>
          <div className="mt-2 min-w-0 rounded-lg border-2 border-signal/50 p-2.5">
            <p className="flex min-w-0 flex-wrap justify-between gap-x-3">
              <span className="font-semibold">
                {step.frame.ttl === undefined ? "Asks about" : "Packet, layer 3"}
              </span>
              <span className="font-mono break-all">
                {step.frame.source} → {step.frame.target}
                {step.frame.ttl === undefined ? "" : `, TTL ${String(step.frame.ttl)}`}
              </span>
            </p>
            <p className="mt-2 rounded-md bg-surface px-2.5 py-1.5 font-mono break-words">
              {step.frame.says}
            </p>
          </div>
        </div>
      )}
      {walk.last && trip.page !== null && (
        <figure className="ai-rise mt-3 min-w-0 overflow-hidden rounded-xl border border-line-strong">
          <figcaption className="border-b border-line bg-surface px-3 py-1.5 text-[0.75rem] text-muted">
            The browser shows
          </figcaption>
          <iframe
            title="The page that came back"
            sandbox=""
            srcDoc={`<style>body{font-family:system-ui;margin:16px}</style>${trip.page}`}
            className="h-32 w-full bg-white"
          />
        </figure>
      )}
    </Walk>
  );
}
