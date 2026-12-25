import { ipToNumber, type NetDevice, type Network } from "@witness/shared";
import {
  cutCable,
  deviceIn,
  macOf,
  promptOf,
  routesOf,
  setVlan,
  switchPorts,
  type NetSession,
  type NetTables,
} from "@witness/shared/netlab";
import { useState, type ReactNode } from "react";
import { button, field } from "@/features/workspace/blocks/net-shape";
import { Settings } from "@/features/workspace/blocks/NetSettings";
import { Console, type Said } from "../Console";
import type { LabWorld } from "./net-labs";

export type Panel = "settings" | "console" | "tables";
const PANELS: { id: Panel; label: string }[] = [
  { id: "settings", label: "Settings" },
  { id: "console", label: "Command line" },
  { id: "tables", label: "What it knows" },
];

/** Everything about the chosen device: its settings, its command line and its tables. */
export function DevicePanel({
  device,
  world,
  tables,
  panel,
  onPanel,
  session,
  screen,
  onRun,
  onChange,
  onNetwork,
  onRemove,
}: {
  device: NetDevice;
  world: LabWorld;
  /** What the devices know at the step that's shown. */
  tables: NetTables;
  panel: Panel;
  onPanel: (panel: Panel) => void;
  session: NetSession;
  screen: readonly Said[];
  onRun: (line: string) => void;
  onChange: (device: NetDevice) => void;
  onNetwork: (network: Network) => void;
  onRemove: () => void;
}) {
  const { network } = world;
  const ends = device.kind === "pc" || device.kind === "server";
  const chips = ends
    ? ["help", "ipconfig", "ping ", "tracert ", "arp -a", "curl "]
    : session.mode === "user"
      ? ["enable"]
      : session.mode === "admin"
        ? device.kind === "router"
          ? ["show ip route", "show ip interface brief", "show arp", "configure terminal"]
          : ["show mac address-table", "show vlan brief", "show interfaces", "configure terminal"]
        : ["?", "exit", "end"];
  return (
    <section
      aria-label={device.label}
      className="min-w-0 rounded-2xl border border-line bg-canvas p-4 sm:p-5"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <h3 className="min-w-0 truncate text-[1.0625rem] font-semibold">{device.label}</h3>
        <div role="group" aria-label="Show" className="ml-auto flex rounded-lg bg-surface p-1">
          {PANELS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={panel === entry.id}
              onClick={() => onPanel(entry.id)}
              className="h-8 rounded-md px-3 text-[0.8125rem] font-medium text-muted hover:text-ink aria-pressed:bg-canvas aria-pressed:text-ink aria-pressed:shadow-sm"
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 min-w-0">
        {panel === "console" ? (
          <Console
            title={device.label}
            lines={screen}
            prompt={promptOf(device, session)}
            onRun={onRun}
            hint={
              ends
                ? "Type help to see the commands, or ping an address."
                : "Type enable, then ? to see the commands."
            }
            chips={chips}
          />
        ) : panel === "tables" ? (
          <Tables device={device} network={network} tables={tables} />
        ) : (
          <div className="grid min-w-0 gap-5 sm:grid-cols-2">
            <Settings device={device} locked={false} onChange={onChange} onRemove={onRemove} />
            <div className="grid min-w-0 content-start gap-5">
              {ends && (
                <Address
                  label="DNS server"
                  value={device.dns ?? ""}
                  placeholder="192.168.1.2"
                  onChange={(value) => {
                    const rest = without(device, "dns");
                    onChange(value ? { ...rest, dns: value } : rest);
                  }}
                />
              )}
              {ends && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={button} onClick={() => onRun("ipconfig /renew")}>
                    Get an address by DHCP
                  </button>
                </div>
              )}
              {ends && <Send onRun={onRun} />}
              <Cables device={device} network={network} onNetwork={onNetwork} />
              {(device.kind === "server" || device.kind === "router") && (
                <Offers device={device} onChange={onChange} />
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const without = <T extends object, K extends keyof T>(from: T, key: K) =>
  Object.fromEntries(Object.entries(from).filter(([name]) => name !== key)) as Omit<T, K>;

function Heading({ children }: { children: ReactNode }) {
  return <h4 className="text-[0.8125rem] font-medium">{children}</h4>;
}

function Address({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-[0.8125rem] font-medium">
      {label}
      <input
        className={field}
        value={value}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(event) => onChange(event.currentTarget.value.trim())}
      />
      {value && ipToNumber(value) === null && (
        <span className="font-normal text-signal">Four numbers from 0 to 255</span>
      )}
    </label>
  );
}

/** A test without typing: ping, find the way, or open a page. */
function Send({ onRun }: { onRun: (line: string) => void }) {
  const [to, setTo] = useState("");
  const [what, setWhat] = useState("ping");
  return (
    <form
      className="grid min-w-0 gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (to.trim()) onRun(`${what} ${to.trim()}`);
      }}
    >
      <Heading>Send something</Heading>
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] gap-1.5">
        <select
          aria-label="What to send"
          value={what}
          onChange={(event) => setWhat(event.currentTarget.value)}
          className={`${field} w-auto font-sans`}
        >
          <option value="ping">Ping</option>
          <option value="tracert">Trace</option>
          <option value="curl">Open</option>
        </select>
        <input
          aria-label="To which address"
          className={field}
          value={to}
          placeholder={what === "curl" ? "www.library.in" : "192.168.1.11"}
          spellCheck={false}
          onChange={(event) => setTo(event.currentTarget.value)}
        />
        <button
          type="submit"
          disabled={!to.trim()}
          className="h-9 rounded-lg bg-ink px-4 text-[0.8125rem] font-semibold text-canvas disabled:opacity-50"
        >
          Go
        </button>
      </div>
    </form>
  );
}

/** The cables of a device: where they lead, their VLAN on a switch, and a way to unplug. */
function Cables({
  device,
  network,
  onNetwork,
}: {
  device: NetDevice;
  network: Network;
  onNetwork: (network: Network) => void;
}) {
  const ports = switchPorts(network, device.id);
  return (
    <div className="min-w-0">
      <Heading>Cables</Heading>
      <ul className="mt-1.5 grid gap-1.5">
        {ports.map((port) => {
          const other = deviceIn(network, port.other);
          const own = port.cable.a === device.id ? port.cable.aPort : port.cable.bPort;
          return (
            <li
              key={port.other}
              className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg bg-surface px-2.5 py-1.5 text-[0.8125rem]"
            >
              <span className="font-mono text-[0.75rem] text-muted">
                {device.kind === "switch" ? port.name : (own ?? "eth0")}
              </span>
              <span className="min-w-0 flex-1 truncate">to {other?.label}</span>
              {device.kind === "switch" &&
                (port.trunk ? (
                  <span className="text-muted">trunk</span>
                ) : (
                  <label className="flex items-center gap-1.5 text-muted">
                    VLAN
                    <input
                      type="number"
                      min={1}
                      max={4094}
                      value={port.vlan}
                      onChange={(event) => {
                        const vlan = Math.round(event.currentTarget.valueAsNumber);
                        if (vlan >= 1 && vlan <= 4094)
                          onNetwork(setVlan(network, port.cable, vlan));
                      }}
                      className="h-7 w-16 rounded-md border border-line-strong bg-canvas px-1.5 font-mono text-ink"
                    />
                  </label>
                ))}
              <button
                type="button"
                onClick={() => onNetwork(cutCable(network, device.id, port.other))}
                aria-label={`Unplug the cable to ${other?.label ?? "it"}`}
                className="font-medium underline underline-offset-4"
              >
                Unplug
              </button>
            </li>
          );
        })}
        {ports.length === 0 && (
          <li className="text-[0.8125rem] text-muted">
            None yet. Press Cable above the drawing, then choose two devices.
          </li>
        )}
      </ul>
    </div>
  );
}

/** What a server does for others: a page, names, and addresses to lend. */
function Offers({
  device,
  onChange,
}: {
  device: NetDevice;
  onChange: (device: NetDevice) => void;
}) {
  const [name, setName] = useState("");
  const [ip, setIp] = useState("");
  const names = Object.entries(device.names ?? {});
  const pool = device.pool;
  const setPool = (change: Partial<NonNullable<NetDevice["pool"]>>) => {
    const next = { from: "", prefix: 24, ...pool, ...change };
    const rest = without(device, "pool");
    onChange(
      next.from || next.gateway || next.dns
        ? {
            ...rest,
            pool: {
              from: next.from,
              prefix: next.prefix,
              ...(next.gateway ? { gateway: next.gateway } : {}),
              ...(next.dns ? { dns: next.dns } : {}),
            },
          }
        : rest,
    );
  };
  return (
    <details
      className="min-w-0 rounded-xl border border-line px-3.5 py-2.5"
      open={Boolean(pool ?? device.page ?? names.length) || undefined}
    >
      <summary className="cursor-pointer text-[0.875rem] font-semibold">What it offers</summary>
      <div className="mt-3 grid min-w-0 gap-4">
        <fieldset className="grid min-w-0 gap-2">
          <legend className="mb-1 text-[0.8125rem] font-medium">DHCP: addresses to lend</legend>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_4.500rem] gap-1.5">
            <input
              aria-label="First address of the pool"
              className={field}
              value={pool?.from ?? ""}
              placeholder="from 192.168.5.100"
              spellCheck={false}
              onChange={(event) => setPool({ from: event.currentTarget.value.trim() })}
            />
            <input
              aria-label="Prefix of the pool"
              className={field}
              inputMode="numeric"
              value={pool ? `/${String(pool.prefix)}` : "/24"}
              onChange={(event) =>
                setPool({ prefix: Number(event.currentTarget.value.replace(/\D/g, "")) || 24 })
              }
            />
          </div>
          <Address
            label="Gateway to hand out"
            value={pool?.gateway ?? ""}
            placeholder="192.168.5.1"
            onChange={(gateway) => setPool({ gateway })}
          />
          <Address
            label="DNS server to hand out"
            value={pool?.dns ?? ""}
            placeholder="192.168.5.2"
            onChange={(dns) => setPool({ dns })}
          />
        </fieldset>
        {device.kind === "server" && (
          <>
            <form
              className="grid min-w-0 gap-1.5"
              onSubmit={(event) => {
                event.preventDefault();
                const wanted = name
                  .trim()
                  .toLowerCase()
                  .replace(/^https?:\/\//, "");
                if (!wanted || ipToNumber(ip) === null) return;
                onChange({ ...device, names: { ...device.names, [wanted]: ip } });
                setName("");
                setIp("");
              }}
            >
              <Heading>DNS: names it knows</Heading>
              {names.map(([known, address]) => (
                <p
                  key={known}
                  className="flex min-w-0 justify-between gap-2 rounded-lg bg-surface px-2.5 py-1.5 font-mono text-[0.75rem]"
                >
                  <span className="min-w-0 break-all">
                    {known} → {address}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${known}`}
                    className="shrink-0 px-1"
                    onClick={() => {
                      onChange({ ...device, names: without(device.names ?? {}, known) });
                    }}
                  >
                    ✕
                  </button>
                </p>
              ))}
              <div className="grid min-w-0 grid-cols-2 gap-1.5">
                <input
                  aria-label="Name"
                  className={field}
                  value={name}
                  placeholder="www.library.in"
                  spellCheck={false}
                  onChange={(event) => setName(event.currentTarget.value)}
                />
                <input
                  aria-label="Its address"
                  className={field}
                  value={ip}
                  placeholder="203.0.113.10"
                  spellCheck={false}
                  onChange={(event) => setIp(event.currentTarget.value.trim())}
                />
              </div>
              <button
                type="submit"
                className={button}
                disabled={!name.trim() || ipToNumber(ip) === null}
              >
                Add the name
              </button>
            </form>
            <label className="grid min-w-0 gap-1 text-[0.8125rem] font-medium">
              Web: the page it sends
              <textarea
                rows={3}
                value={device.page ?? ""}
                placeholder="<h1>Hello</h1>"
                spellCheck={false}
                maxLength={2000}
                onChange={(event) => {
                  const rest = without(device, "page");
                  onChange(
                    event.currentTarget.value ? { ...rest, page: event.currentTarget.value } : rest,
                  );
                }}
                className="w-full min-w-0 resize-y rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 font-mono text-[0.8125rem] outline-none focus:border-ink"
              />
            </label>
          </>
        )}
      </div>
    </details>
  );
}

/** The tables of the chosen device, as they are at the step that's shown. */
function Tables({
  device,
  network,
  tables,
}: {
  device: NetDevice;
  network: Network;
  tables: NetTables;
}) {
  const arp = Object.entries(tables.arp[device.id] ?? {});
  const ports = switchPorts(network, device.id);
  const macs = Object.entries(tables.mac[device.id] ?? {}).map(([key, other]) => {
    const [vlan = "1", mac = ""] = key.split(" ");
    return [
      vlan,
      mac,
      `${ports.find((port) => port.other === other)?.name ?? "?"}, to ${deviceIn(network, other)?.label ?? ""}`,
    ];
  });
  return (
    <div className="grid min-w-0 gap-5">
      {device.kind === "switch" ? (
        <Rows
          title="MAC address table"
          lead="Learned from the sender of every frame. It decides which port a frame leaves by."
          head={["VLAN", "MAC address", "Port"]}
          rows={macs}
          empty="Empty. It learns as soon as somebody sends."
        />
      ) : (
        <Rows
          title="ARP table"
          lead="Which card belongs to which address, on its own wires."
          head={["IP address", "MAC address"]}
          rows={arp}
          empty="Empty. The first ping fills it."
        />
      )}
      {device.kind === "router" && (
        <Rows
          title="Routing table"
          lead="C is a network at one of its own ports, S a route a person gave it. The longest match wins."
          head={["", "Network", "Way"]}
          rows={routesOf(device).map((row) => [row.kind, row.to, row.via])}
          empty="Empty. Give the ports their addresses."
        />
      )}
      {device.kind !== "switch" && (
        <p className="text-[0.8125rem] text-muted">
          Its cards:{" "}
          <span className="font-mono">
            {Object.keys(device.ports)
              .map((port) => `${port} ${macOf(network, device.id, port)}`)
              .join(", ") || "none"}
          </span>
        </p>
      )}
    </div>
  );
}

function Rows({
  title,
  lead,
  head,
  rows,
  empty,
}: {
  title: string;
  lead: string;
  head: string[];
  rows: string[][];
  empty: string;
}) {
  return (
    <div className="min-w-0">
      <h4 className="text-[0.9375rem] font-semibold">{title}</h4>
      <p className="mt-0.5 text-[0.8125rem] text-pretty text-muted">{lead}</p>
      {rows.length ? (
        <div
          role="group"
          aria-label={title}
          // It may scroll, so it has to be reachable without a mouse.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="mt-2 overflow-x-auto"
        >
          <table className="w-full text-left text-[0.8125rem]">
            <thead>
              <tr className="border-b border-line text-muted">
                {head.map((cell, i) => (
                  <th key={i} scope="col" className="py-1.5 pr-4 font-medium">
                    {cell || <span className="sr-only">Kind</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.join(" ")} className="ai-rise border-b border-line font-mono">
                  {row.map((cell, i) => (
                    <td key={i} className="py-1.5 pr-4">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-[0.8125rem]">{empty}</p>
      )}
    </div>
  );
}
