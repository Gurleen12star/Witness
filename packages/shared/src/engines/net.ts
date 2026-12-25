/**
 * A small network: computers, switches and routers, joined by cables, that a student addresses and
 * tests with ping. Every hop follows the real rules (own network or gateway, longest prefix, TTL),
 * so a wrong mask fails here for the same reason it fails in a real lab.
 */

export type NetPort = { ip: string; prefix: number } | null;
export type NetRoute = { network: string; prefix: number; via: string };
export type NetDevice = {
  id: string;
  kind: "pc" | "server" | "switch" | "router";
  label: string;
  /** Where it's drawn, in percent of the drawing. */
  x: number;
  y: number;
  /** One address for a computer; one for each port of a router, by the port's name. */
  ports: Record<string, NetPort>;
  gateway?: string;
  routes?: NetRoute[];
  /** The networks a router tells others about with RIP, and what it has learned that way. */
  rip?: string[];
  learned?: (NetRoute & { hops: number })[];
  /** A computer's name server, and what a server offers: names, a page, addresses to lend. */
  dns?: string;
  names?: Record<string, string>;
  page?: string;
  pool?: { from: string; prefix: number; gateway?: string; dns?: string };
  /** Whether the student may change it. */
  locked?: boolean;
};
export type NetCable = {
  a: string;
  aPort?: string;
  b: string;
  bPort?: string;
  /** The VLAN of a switch port with a device on it: 1 when nothing is said. Between switches all pass. */
  vlan?: number;
};
export type Network = { devices: NetDevice[]; cables: NetCable[] };
export type NetGoal =
  | { kind: "ping"; from: string; to: string; works: boolean; label: string }
  /** The port's address is inside a network, and nobody else has it. */
  | {
      kind: "inside";
      device: string;
      port: string;
      network: string;
      prefix: number;
      label: string;
    };

/* --------------------------------------------------------------------------- Addresses */

export function ipToNumber(ip: string): number | null {
  const parts = ip.trim().split(".");
  if (
    parts.length !== 4 ||
    parts.some((part) => !/^(0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255)
  )
    return null;
  return parts.reduce((sum, part) => sum * 256 + Number(part), 0);
}
export const numberToIp = (n: number) =>
  [24, 16, 8, 0].map((shift) => Math.floor(n / 2 ** shift) % 256).join(".");
export const networkOf = (ip: number, prefix: number) => ip - (ip % 2 ** (32 - prefix));
export const broadcastOf = (ip: number, prefix: number) =>
  networkOf(ip, prefix) + 2 ** (32 - prefix) - 1;
export const maskOf = (prefix: number) => numberToIp(2 ** 32 - 2 ** (32 - prefix));
export const hostsIn = (prefix: number) =>
  prefix >= 31 ? (prefix === 31 ? 2 : 1) : 2 ** (32 - prefix) - 2;
export const sameNetwork = (a: string, b: string, prefix: number) => {
  const [x, y] = [ipToNumber(a), ipToNumber(b)];
  return x !== null && y !== null && networkOf(x, prefix) === networkOf(y, prefix);
};

/** What's wrong with an address on a port, in words, or null when a device may use it. */
export function portProblem(port: NetPort): string | null {
  if (!port) return "It has no address yet";
  const ip = ipToNumber(port.ip);
  if (ip === null)
    return `${port.ip || "Nothing"} isn't an IPv4 address: four numbers from 0 to 255`;
  if (!Number.isInteger(port.prefix) || port.prefix < 1 || port.prefix > 30)
    return "Use a prefix from /1 to /30";
  if (ip === networkOf(ip, port.prefix))
    return `${port.ip} names the whole network /${port.prefix}, not a device`;
  if (ip === broadcastOf(ip, port.prefix))
    return `${port.ip} is the broadcast address of its network`;
  return null;
}

/* -------------------------------------------------------------------------------- Ping */

export type PingResult = {
  ok: boolean;
  /** The devices the request went through, for the animation. */
  path: string[];
  /** Where it stopped and why, in plain words. */
  why: string;
};

/** The ports that share a wire with this one, through any switches between, in the same VLAN. */
export function neighbours(
  network: Network,
  device: string,
  port: string,
): { device: NetDevice; port: string; through: string[] }[] {
  const byId = new Map(network.devices.map((d) => [d.id, d]));
  const found: { device: NetDevice; port: string; through: string[] }[] = [];
  const seen = new Set<string>([device]);
  const visit = (id: string, own: string | null, through: string[], vlan: number | null) => {
    for (const cable of network.cables) {
      for (const [me, myPort, other, otherPort] of [
        [cable.a, cable.aPort, cable.b, cable.bPort],
        [cable.b, cable.bPort, cable.a, cable.aPort],
      ] as const) {
        if (me !== id || (own !== null && (myPort ?? "eth0") !== own)) continue;
        const next = byId.get(other);
        if (!next || seen.has(other)) continue;
        // Frames keep their VLAN on the cable between two switches; any other port has just one.
        const trunk = next.kind === "switch" && byId.get(me)?.kind === "switch";
        const tag = trunk ? vlan : (cable.vlan ?? 1);
        if (vlan !== null && tag !== vlan) continue;
        if (next.kind === "switch") {
          seen.add(other);
          visit(other, null, [...through, other], tag);
        } else found.push({ device: next, port: otherPort ?? "eth0", through });
      }
    }
  };
  visit(device, port, [], null);
  return found;
}

/** The way a device sends to an address: straight, or through the next router. */
export function wayFrom(
  device: NetDevice,
  target: string,
): { port: string; next: string } | string {
  for (const [name, port] of Object.entries(device.ports))
    if (port && !portProblem(port) && sameNetwork(port.ip, target, port.prefix))
      return { port: name, next: target };
  if (device.kind !== "router") {
    if (!device.gateway)
      return `${target} is on another network, and ${device.label} has no default gateway`;
    const own = Object.entries(device.ports).find(
      ([, port]) => port && sameNetwork(port.ip, device.gateway ?? "", port.prefix),
    );
    if (!own)
      return `The gateway ${device.gateway} isn't on ${device.label}'s own network, so it can't be reached`;
    return { port: own[0], next: device.gateway };
  }
  const goal = ipToNumber(target);
  // A route a person gave comes before one that was learned, when both fit equally well.
  const best = [...(device.routes ?? []), ...(device.learned ?? [])]
    .filter((route) => {
      const start = ipToNumber(route.network);
      return (
        goal !== null &&
        start !== null &&
        (route.prefix === 0 || networkOf(goal, route.prefix) === networkOf(start, route.prefix))
      );
    })
    .sort((a, b) => b.prefix - a.prefix)[0];
  if (!best) return `${device.label} has no route to ${target}`;
  const own = Object.entries(device.ports).find(
    ([, port]) => port && sameNetwork(port.ip, best.via, port.prefix),
  );
  if (!own)
    return `${device.label}'s route points to ${best.via}, which is on none of its networks`;
  return { port: own[0], next: best.via };
}

function walk(
  network: Network,
  from: NetDevice,
  target: string,
  path: string[],
): { ok: boolean; at: NetDevice; why: string } {
  let here = from;
  for (let ttl = 16; ttl > 0; ttl -= 1) {
    if (Object.values(here.ports).some((port) => port?.ip === target))
      return { ok: true, at: here, why: "" };
    if (here !== from && here.kind !== "router")
      return {
        ok: false,
        at: here,
        why: `${here.label} isn't ${target} and doesn't pass packets on`,
      };
    const way = wayFrom(here, target);
    if (typeof way === "string") return { ok: false, at: here, why: way };
    const found = neighbours(network, here.id, way.port).filter(
      ({ device, port }) => device.ports[port]?.ip === way.next,
    );
    const [next, twin] = found;
    if (!next)
      return {
        ok: false,
        at: here,
        why: `${here.label} asked “who has ${way.next}?” and nobody on that wire answered`,
      };
    if (twin)
      return {
        ok: false,
        at: here,
        why: `${way.next} is used twice: ${next.device.label} and ${twin.device.label}`,
      };
    path.push(...next.through, next.device.id);
    here = next.device;
  }
  return {
    ok: false,
    at: here,
    why: "The packet went round in a circle until its TTL ran out. Two routes point at each other",
  };
}

/** Sends a ping and waits for its answer: both directions must work. */
export function ping(network: Network, fromId: string, toId: string): PingResult {
  const from = network.devices.find((device) => device.id === fromId);
  const to = network.devices.find((device) => device.id === toId);
  if (!from || !to) return { ok: false, path: [], why: "There's no such device" };
  const [mine, theirs] = [
    Object.values(from.ports).find(Boolean) ?? null,
    Object.values(to.ports).find(Boolean) ?? null,
  ];
  for (const [device, port] of [
    [from, mine],
    [to, theirs],
  ] as const) {
    const problem = portProblem(port);
    if (problem)
      return {
        ok: false,
        path: [from.id],
        why: `${device.label}: ${problem.charAt(0).toLowerCase()}${problem.slice(1)}`,
      };
  }
  const path = [from.id];
  const there = walk(network, from, theirs?.ip ?? "", path);
  if (!there.ok) return { ok: false, path, why: there.why };
  const back = walk(network, to, mine?.ip ?? "", []);
  if (!back.ok)
    return {
      ok: false,
      path,
      why: `The request arrived, but the answer didn't come back. ${back.why}`,
    };
  return { ok: true, path, why: `${to.label} answered from ${theirs?.ip}` };
}

export function reached(network: Network, goal: NetGoal): boolean {
  if (goal.kind === "ping") return ping(network, goal.from, goal.to).ok === goal.works;
  const port =
    network.devices.find((device) => device.id === goal.device)?.ports[goal.port] ?? null;
  if (!port || portProblem(port)) return false;
  const all = network.devices
    .flatMap((device) => Object.values(device.ports))
    .filter((other) => other?.ip === port.ip);
  return (
    port.prefix === goal.prefix &&
    sameNetwork(port.ip, goal.network, goal.prefix) &&
    all.length === 1
  );
}
