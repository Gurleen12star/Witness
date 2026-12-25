import { ipToNumber, maskOf, portProblem, type NetDevice, type NetPort } from "@witness/shared";
import { useState } from "react";
import { button, field, NAMES, portsOf } from "./net-shape";

/** One device's addresses. What's typed counts at once; a mistake is named under its field. */
export function Settings({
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
