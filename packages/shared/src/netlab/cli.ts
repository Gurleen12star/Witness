import {
  ipToNumber,
  maskOf,
  networkOf,
  numberToIp,
  portProblem,
  type NetCable,
  type NetDevice,
  type NetPort,
  type Network,
} from "../engines/net.js";
import { settle, traceRip } from "./rip.js";
import {
  macOf,
  noTables,
  traceLease,
  tracePing,
  traceVisit,
  type NetTables,
  type NetTrace,
} from "./trace.js";

/** A network and what its devices have learned. */
export type NetWorld = { network: Network; tables: NetTables };
/** Where a router's or a switch's command line is: like in the real one, settings have levels. */
export type NetSession = {
  mode: "user" | "admin" | "config" | "port" | "rip";
  port?: string;
  vlan?: number;
};
export const NEW_SESSION: NetSession = { mode: "user" };
export type NetReply = {
  world: NetWorld;
  session: NetSession;
  output: string;
  trace?: NetTrace;
  page?: string | null;
};

export const deviceIn = (network: Network, id: string) =>
  network.devices.find((device) => device.id === id);
export const changeDevice = (
  network: Network,
  id: string,
  change: (device: NetDevice) => NetDevice,
): Network => ({
  ...network,
  devices: network.devices.map((device) => (device.id === id ? change(device) : device)),
});
/** The /24 of a mask such as 255.255.255.0, or null when it isn't one. */
export function prefixOf(mask: string): number | null {
  if (/^\/?\d{1,2}$/.test(mask)) {
    const prefix = Number(mask.replace("/", ""));
    return prefix <= 32 ? prefix : null;
  }
  for (let prefix = 0; prefix <= 32; prefix += 1) if (maskOf(prefix) === mask) return prefix;
  return null;
}

/** The ports of a switch, one for each cable, in the order they were plugged in. */
export const switchPorts = (network: Network, id: string) =>
  network.cables
    .filter((cable) => cable.a === id || cable.b === id)
    .map((cable, i) => {
      const other = cable.a === id ? cable.b : cable.a;
      return {
        name: `f${String(i + 1)}`,
        cable,
        other,
        trunk: deviceIn(network, other)?.kind === "switch",
        vlan: cable.vlan ?? 1,
      };
    });

const KINDS = ["pc", "server", "switch", "router"] as const;
export const KIND_NAMES = {
  pc: "Computer",
  server: "Server",
  switch: "Switch",
  router: "Router",
} as const;

/** A new device, named after its kind and number. */
export function addDevice(
  network: Network,
  kind: NetDevice["kind"],
  place?: { x: number; y: number },
  own?: { id: string; label: string },
): { network: Network; id: string } {
  let n = 1;
  while (network.devices.some((entry) => entry.id === `${kind}${String(n)}`)) n += 1;
  const id = own?.id ?? `${kind}${String(n)}`;
  const spot = place ?? {
    x: 14 + ((network.devices.length * 17) % 74),
    y: 16 + ((network.devices.length * 19) % 62),
  };
  const device: NetDevice = {
    id,
    kind,
    label: own?.label ?? `${KIND_NAMES[kind]} ${String(n)}`,
    ...spot,
    ports: kind === "pc" || kind === "server" ? { eth0: null } : {},
  };
  return { network: { ...network, devices: [...network.devices, device] }, id };
}

/** A cable between two devices, or why there can't be one. A router gets a new port for each. */
export function joinDevices(
  network: Network,
  from: string,
  to: string,
  vlan?: number,
): Network | string {
  const [a, b] = [deviceIn(network, from), deviceIn(network, to)];
  if (!a || !b) return "There's no such device.";
  if (a === b) return "A cable needs two different devices.";
  if (
    network.cables.some(
      (one) => (one.a === from && one.b === to) || (one.a === to && one.b === from),
    )
  )
    return `${a.label} and ${b.label} are joined already.`;
  for (const device of [a, b])
    if (
      (device.kind === "pc" || device.kind === "server") &&
      network.cables.some((one) => one.a === device.id || one.b === device.id)
    )
      return `${device.label} has one network card, and it's in use. Put a switch between.`;
  let next = network;
  const portFor = (device: NetDevice): string | undefined => {
    if (device.kind !== "router") return undefined;
    let n = 0;
    while (
      network.cables.some(
        (one) =>
          (one.a === device.id && one.aPort === `g${String(n)}`) ||
          (one.b === device.id && one.bPort === `g${String(n)}`),
      )
    )
      n += 1;
    const port = `g${String(n)}`;
    next = changeDevice(next, device.id, (one) => ({
      ...one,
      ports: { ...one.ports, [port]: one.ports[port] ?? null },
    }));
    return port;
  };
  const [aPort, bPort] = [portFor(a), portFor(b)];
  const cable: NetCable = {
    a: from,
    b: to,
    ...(aPort ? { aPort } : {}),
    ...(bPort ? { bPort } : {}),
    ...(vlan && vlan !== 1 ? { vlan } : {}),
  };
  return { ...next, cables: [...next.cables, cable] };
}

/** Takes a device away with its cables, or one cable. */
export const removeDevice = (network: Network, id: string): Network => ({
  devices: network.devices.filter((device) => device.id !== id),
  cables: network.cables.filter((cable) => cable.a !== id && cable.b !== id),
});
export const cutCable = (network: Network, a: string, b: string): Network => ({
  ...network,
  cables: network.cables.filter(
    (cable) => !((cable.a === a && cable.b === b) || (cable.a === b && cable.b === a)),
  ),
});

const table = (rows: string[][]): string => {
  const wide = (rows[0] ?? []).map((_, i) => Math.max(...rows.map((row) => (row[i] ?? "").length)));
  return rows
    .map((row) =>
      row
        .map((cell, i) => cell.padEnd((wide[i] ?? 0) + 3))
        .join("")
        .trimEnd(),
    )
    .join("\n");
};
/** A word of a command, shortened as people type it: “sh” for “show”. */
const is = (word: string | undefined, full: string, least = 1) =>
  Boolean(word && word.length >= least && full.startsWith(word.toLowerCase()));

const arpRows = (world: NetWorld, id: string) =>
  Object.entries(world.tables.arp[id] ?? {}).map(([ip, mac]) => [ip, mac, "dynamic"]);

/** The routes a router works with: its own networks, and those it was given. */
export function routesOf(device: NetDevice): { kind: "C" | "S" | "R"; to: string; via: string }[] {
  const own = Object.entries(device.ports).flatMap(([name, port]) =>
    port && !portProblem(port)
      ? [
          {
            kind: "C" as const,
            to: `${numberToIp(networkOf(ipToNumber(port.ip) ?? 0, port.prefix))}/${String(port.prefix)}`,
            via: name,
          },
        ]
      : [],
  );
  const given = (device.routes ?? []).map((route) => ({
    kind: "S" as const,
    to: `${route.network}/${String(route.prefix)}`,
    via: route.via,
  }));
  const learned = (device.learned ?? []).map((route) => ({
    kind: "R" as const,
    to: `${route.network}/${String(route.prefix)}`,
    via: `${route.via}, ${String(route.hops)} ${route.hops === 1 ? "hop" : "hops"}`,
  }));
  return [...own, ...given, ...learned];
}

const PC_HELP = [
  ["ipconfig", "your address, mask, gateway and name server"],
  ["ipconfig 192.168.1.10 255.255.255.0 192.168.1.1", "set address, mask and gateway"],
  ["ipconfig /renew", "ask a DHCP server for an address"],
  ["dns 192.168.1.2", "set the name server"],
  ["ping 192.168.1.11", "is the other side there?"],
  ["tracert 10.0.2.10", "which routers lie on the way?"],
  ["arp -a", "the MAC addresses learned so far"],
  ["nslookup www.example.in", "the address behind a name"],
  ["curl www.example.in", "open a web page"],
];
const IOS_HELP: Record<NetSession["mode"], string[][]> = {
  user: [["enable", "go to the level that may change things"]],
  admin: [
    ["show ip interface brief", "the ports and their addresses"],
    ["show ip route", "the routing table"],
    ["show arp", "MAC addresses learned so far"],
    ["show mac address-table", "a switch: who is behind which port"],
    ["show vlan brief", "a switch: which port is in which VLAN"],
    ["debug ip rip", "watch what routers tell each other"],
    ["ping 10.0.0.2", "test the way to an address"],
    ["configure terminal", "change the settings"],
  ],
  config: [
    ["interface g0", "choose a port (a switch: f1, f2 …)"],
    ["ip route 192.168.2.0 255.255.255.0 10.0.0.2", "a way to another network"],
    ["no ip route 192.168.2.0 255.255.255.0", "take it away"],
    ["router rip", "let routers tell each other their networks"],
    ["hostname R1", "a name for the device"],
    ["exit", "back"],
  ],
  rip: [
    ["network 192.168.1.0", "announce this network, and talk on its port"],
    ["no network 192.168.1.0", "stop it"],
    ["exit", "back"],
  ],
  port: [
    ["ip address 192.168.1.1 255.255.255.0", "a router: the address of this port"],
    ["switchport access vlan 10", "a switch: put this port into VLAN 10"],
    ["no shutdown", "switch the port on"],
    ["exit", "back"],
  ],
};

/** What stands before the cursor. */
export function promptOf(device: NetDevice, session: NetSession): string {
  if (device.kind === "pc" || device.kind === "server") return "C:\\>";
  const name = device.label.replace(/\s+/g, "");
  return {
    user: `${name}>`,
    admin: `${name}#`,
    config: `${name}(config)#`,
    port: `${name}(config-if)#`,
    rip: `${name}(config-router)#`,
  }[session.mode];
}

/** Runs one line on a device, the way its own command line would. */
export function runNet(world: NetWorld, id: string, session: NetSession, line: string): NetReply {
  const device = deviceIn(world.network, id);
  const words = line.trim().split(/\s+/).filter(Boolean);
  const say = (output: string, more: Partial<NetReply> = {}): NetReply => ({
    world,
    session,
    output,
    ...more,
  });
  if (!device) return say("There's no such device.");
  if (!words.length) return say("");
  const reply =
    device.kind === "pc" || device.kind === "server"
      ? computer(world, device, words, say)
      : ios(world, device, session, words, say);
  // A change here may change what routers learn from each other.
  return reply.world.network === world.network
    ? reply
    : { ...reply, world: { ...reply.world, network: settle(reply.world.network) } };
}

type Say = (output: string, more?: Partial<NetReply>) => NetReply;

function pinged(world: NetWorld, device: NetDevice, target: string, say: Say): NetReply {
  const trace = tracePing(world.network, device.id, target, world.tables);
  return say(
    trace.ok
      ? `Pinging ${target} with 32 bytes of data:\nReply from ${target}: bytes=32 time<1ms TTL=${String(64 - Math.max(0, trace.hops.length - 1))}\n\n1 sent, 1 received, 0% lost`
      : `Pinging ${target} with 32 bytes of data:\nRequest timed out.\n\n${trace.why}.`,
    { trace, world: { ...world, tables: trace.tables } },
  );
}
function traced(world: NetWorld, device: NetDevice, target: string, say: Say): NetReply {
  const trace = tracePing(world.network, device.id, target, world.tables);
  const rows = trace.hops.map((hop, i) => {
    const at = deviceIn(world.network, hop);
    const before = i === 0 ? device.id : (trace.hops[i - 1] ?? "");
    const facing = facingPort(world.network, hop, before);
    const shown = Object.values(at?.ports ?? {}).some((port) => port?.ip === target)
      ? target
      : (facing?.ip ?? "*");
    return `  ${String(i + 1)}    <1 ms   ${shown.padEnd(16)} ${at?.label ?? ""}`;
  });
  return say(
    `Tracing the route to ${target}\n\n${rows.join("\n")}${rows.length ? "\n\n" : ""}${trace.ok ? "Trace complete." : `It ends here: ${trace.why}.`}`,
    { trace, world: { ...world, tables: trace.tables } },
  );
}
/** The port of a device that shares a network with the one before it. */
function facingPort(network: Network, id: string, before: string): NetPort {
  const [here, there] = [deviceIn(network, id), deviceIn(network, before)];
  for (const port of Object.values(here?.ports ?? {}))
    for (const other of Object.values(there?.ports ?? {}))
      if (
        port &&
        other &&
        port.prefix === other.prefix &&
        networkOf(ipToNumber(port.ip) ?? 0, port.prefix) ===
          networkOf(ipToNumber(other.ip) ?? 1, port.prefix)
      )
        return port;
  return null;
}

function computer(world: NetWorld, device: NetDevice, words: string[], say: Say): NetReply {
  const [name = "", first = "", second = "", third = ""] = words;
  const command = name.toLowerCase();
  const network = (change: (device: NetDevice) => NetDevice): NetWorld => ({
    ...world,
    network: changeDevice(world.network, device.id, change),
  });
  if (command === "help" || command === "?") return say(table(PC_HELP));
  if (command === "ipconfig" || command === "ifconfig") {
    const port = device.ports.eth0 ?? null;
    if (!first || first === "/all")
      return say(
        table([
          ["IPv4 address", port?.ip ?? "0.0.0.0"],
          ["Subnet mask", port ? maskOf(port.prefix) : "0.0.0.0"],
          ["Default gateway", device.gateway ?? "none"],
          ["DNS server", device.dns ?? "none"],
          ...(first ? [["Physical address", macOf(world.network, device.id)]] : []),
        ]),
      );
    if (/^\/(renew|dhcp)$/i.test(first)) {
      const lease = traceLease(world.network, device.id, world.tables);
      return say(lease.ok ? `${lease.why}.` : `DHCP request failed. ${lease.why}.`, {
        trace: lease,
        world: { network: lease.network, tables: lease.tables },
      });
    }
    if (/^\/release$/i.test(first))
      return say("The address was given back.", {
        world: network(({ gateway: _g, dns: _d, ...rest }) => ({ ...rest, ports: { eth0: null } })),
      });
    const [ip = "", slash] = first.split("/");
    const prefix = prefixOf(slash ?? second);
    const gateway = slash ? second : third;
    if (prefix === null)
      return say(
        "The mask is missing or wrong. Write: ipconfig 192.168.1.10 255.255.255.0 192.168.1.1",
      );
    const problem = portProblem({ ip, prefix });
    if (problem) return say(`${problem}.`);
    if (gateway && ipToNumber(gateway) === null) return say(`${gateway} isn't an IPv4 address.`);
    return say(
      `Address set: ${ip}, mask ${maskOf(prefix)}${gateway ? `, gateway ${gateway}` : ""}.`,
      {
        world: network((one) => ({
          ...one,
          ports: { eth0: { ip, prefix } },
          ...(gateway ? { gateway } : {}),
        })),
      },
    );
  }
  if (command === "dns") {
    if (ipToNumber(first) === null)
      return say("Write the address of the name server: dns 192.168.1.2");
    return say(`Name server set: ${first}.`, { world: network((one) => ({ ...one, dns: first })) });
  }
  if (command === "ping") {
    if (!first) return say("Whom? Write: ping 192.168.1.11");
    const target = ipToNumber(first) === null ? null : first;
    if (target) return pinged(world, device, target, say);
    return say(`Ping needs an address here. Ask for it first: nslookup ${first}`);
  }
  if (command === "tracert" || command === "traceroute")
    return ipToNumber(first) === null
      ? say("Write an address: tracert 10.0.2.10")
      : traced(world, device, first, say);
  if (command === "arp") {
    const rows = arpRows(world, device.id);
    return say(
      rows.length
        ? table([["Internet address", "Physical address", "Type"], ...rows])
        : "The ARP table is empty. Send a ping first.",
    );
  }
  if (command === "nslookup") {
    if (!first) return say("Which name? Write: nslookup www.example.in");
    if (!device.dns) return say("No name server is set. Write: dns, and its address.");
    const server = world.network.devices.find((one) =>
      Object.values(one.ports).some((port) => port?.ip === device.dns),
    );
    const trace = tracePing(world.network, device.id, device.dns, world.tables);
    if (!trace.ok)
      return say(`The name server ${device.dns} doesn't answer. ${trace.why}.`, { trace });
    const found = server?.names?.[first.toLowerCase()];
    return say(
      found
        ? `Server:   ${device.dns}\nName:     ${first}\nAddress:  ${found}`
        : `Server:   ${device.dns}\n${first} isn't known there.`,
      { trace, world: { ...world, tables: trace.tables } },
    );
  }
  if (command === "curl" || command === "start" || command === "open") {
    if (!first) return say("Which page? Write: curl www.example.in");
    const visit = traceVisit(world.network, device.id, first, world.tables);
    return say(visit.ok ? `HTTP/1.1 200 OK\n\n${visit.page ?? ""}` : `${visit.why}.`, {
      trace: visit,
      page: visit.page,
      world: { ...world, tables: visit.tables },
    });
  }
  if (command === "netstat") return say("No open connections.");
  return say(`“${name}” isn't a command here. Type help to see what there is.`);
}

/** The port a person means: g0, g0/1, gigabitethernet0/0, f3, fastethernet0/3. */
function portNamed(
  word: string,
  more: string | undefined,
  kind: "router" | "switch",
): string | null {
  const text = `${word}${more ?? ""}`.toLowerCase();
  const found =
    /^(g|gi|gig|gigabitethernet|f|fa|fastethernet|e|eth|ethernet)(?:(\d+)\/)?(\d+)$/.exec(text);
  if (!found) return null;
  return `${kind === "router" ? "g" : "f"}${found[3] ?? "0"}`;
}

function ios(
  world: NetWorld,
  device: NetDevice,
  session: NetSession,
  words: string[],
  say: Say,
): NetReply {
  const [a = "", b, c, d, e] = words;
  const { network } = world;
  const to = (next: NetSession, output = ""): NetReply => say(output, { session: next });
  const set = (change: (device: NetDevice) => NetDevice, output = ""): NetReply =>
    say(output, { world: { ...world, network: changeDevice(network, device.id, change) } });
  const router = device.kind === "router";
  if (a === "?" || a === "help") return say(table(IOS_HELP[session.mode]));
  if (is(a, "end", 3) && session.mode !== "user") return to({ mode: "admin" });
  if (is(a, "exit", 2) || is(a, "quit", 1))
    return to(
      session.mode === "port" || session.mode === "rip"
        ? { mode: "config" }
        : session.mode === "config"
          ? { mode: "admin" }
          : { mode: "user" },
    );
  if (session.mode === "user") {
    if (is(a, "enable", 2)) return to({ mode: "admin" });
    if (is(a, "ping", 1) && b) return pinged(world, device, b, say);
    return say("This level only looks. Type enable first.");
  }
  // “do show …” works from the settings, as in the real one.
  const looking = session.mode === "admin" ? words : a === "do" ? words.slice(1) : null;
  if (looking) {
    const [x, y, z, w] = looking;
    if (is(x, "enable", 2)) return say("");
    if (is(x, "disable", 3)) return to({ mode: "user" });
    if (is(x, "configure", 4))
      return to({ mode: "config" }, "One setting a line. Type end when you're done.");
    if (is(x, "write", 2) || is(x, "copy", 3)) return say("Building configuration…\n[OK]");
    if (is(x, "ping", 1) && y) return pinged(world, device, y, say);
    if ((is(x, "traceroute", 2) || x === "tracert") && y) return traced(world, device, y, say);
    if (is(x, "debug", 3)) {
      const trace = traceRip(network, device.id, world.tables);
      return say(trace.ok ? "RIP: sending updates to all neighbours." : `${trace.why}.`, { trace });
    }
    if (is(x, "show", 2)) {
      if (y === "?") return say(table(IOS_HELP.admin.filter(([line]) => line?.startsWith("show"))));
      if (y === "ip" && is(z, "interface", 3)) {
        return say(
          router
            ? table([
                ["Interface", "IP address", "Status", "Protocol"],
                ...Object.entries(device.ports).map(([name, port]) => [
                  name,
                  port ? port.ip : "unassigned",
                  "up",
                  port ? "up" : "down",
                ]),
              ])
            : "A switch works with MAC addresses. Try: show mac address-table",
        );
      }
      if (y === "ip" && is(z, "route", 2)) {
        if (!router) return say("A switch has no routing table: it stays inside one network.");
        const rows = routesOf(device);
        return say(
          `Codes: C - connected, S - static, R - RIP\n\n${
            rows.length
              ? table(
                  rows.map((row) => [
                    row.kind,
                    row.to,
                    row.kind === "C" ? `is directly connected, ${row.via}` : `via ${row.via}`,
                  ]),
                )
              : "The table is empty. Give the ports their addresses first."
          }`,
        );
      }
      if (is(y, "arp", 2) || (y === "ip" && is(z, "arp", 2))) {
        const rows = arpRows(world, device.id);
        return say(
          rows.length
            ? table([["Address", "Hardware address", "Type"], ...rows])
            : "The ARP table is empty.",
        );
      }
      if (is(y, "mac", 2) || y === "mac-address-table") {
        if (router) return say("A router has no such table. Try: show arp");
        const ports = switchPorts(network, device.id);
        const rows = Object.entries(world.tables.mac[device.id] ?? {}).map(([key, other]) => {
          const [vlan = "1", mac = ""] = key.split(" ");
          return [vlan, mac, "dynamic", ports.find((port) => port.other === other)?.name ?? "?"];
        });
        return say(
          rows.length
            ? table([["VLAN", "MAC address", "Type", "Port"], ...rows])
            : "The table is empty. A switch learns when somebody sends.",
        );
      }
      if (is(y, "vlan", 2)) {
        if (router) return say("VLANs are set on a switch.");
        const ports = switchPorts(network, device.id);
        const vlans = [
          ...new Set([1, ...ports.filter((port) => !port.trunk).map((port) => port.vlan)]),
        ].sort((m, n) => m - n);
        return say(
          `${table([
            ["VLAN", "Ports"],
            ...vlans.map((vlan) => [
              String(vlan),
              ports
                .filter((port) => !port.trunk && port.vlan === vlan)
                .map((port) => port.name)
                .join(", ") || "none",
            ]),
          ])}${
            ports.some((port) => port.trunk)
              ? `\n\nTrunk, all VLANs: ${ports
                  .filter((port) => port.trunk)
                  .map((port) => port.name)
                  .join(", ")}`
              : ""
          }`,
        );
      }
      if (is(y, "interfaces", 3)) {
        const ports = switchPorts(network, device.id);
        return say(
          router
            ? Object.keys(device.ports).join("\n") || "No cable is plugged in."
            : table([
                ["Port", "Leads to", "VLAN"],
                ...ports.map((port) => [
                  port.name,
                  deviceIn(network, port.other)?.label ?? "",
                  port.trunk ? "trunk" : String(port.vlan),
                ]),
              ]),
        );
      }
      if (is(y, "running-config", 3) || is(y, "startup-config", 3)) {
        const parts = [
          `hostname ${device.label.replace(/\s+/g, "")}`,
          ...Object.entries(device.ports).map(
            ([name, port]) =>
              `!\ninterface ${name}\n ${port ? `ip address ${port.ip} ${maskOf(port.prefix)}` : "no ip address"}`,
          ),
          ...(device.rip?.length
            ? [`!\nrouter rip\n${device.rip.map((entry) => ` network ${entry}`).join("\n")}`]
            : []),
          ...(device.routes ?? []).map(
            (route) => `ip route ${route.network} ${maskOf(route.prefix)} ${route.via}`,
          ),
          ...(router
            ? []
            : switchPorts(network, device.id).map(
                (port) =>
                  `!\ninterface ${port.name}\n switchport ${port.trunk ? "mode trunk" : `access vlan ${String(port.vlan)}`}`,
              )),
        ];
        return say(`${parts.join("\n")}\n!\nend`);
      }
      return say(
        `Nothing to show for “${[y, z, w].filter(Boolean).join(" ")}”. Type show ? for the list.`,
      );
    }
    if (session.mode === "admin")
      return say(
        `“${words.join(" ")}” isn't known at this level. Type ? for the list${is(x, "interface", 3) || x === "ip" ? ", or configure terminal to change settings" : ""}.`,
      );
  }
  if (is(a, "interface", 3)) {
    const port = b ? portNamed(b, c, router ? "router" : "switch") : null;
    if (!port) return say("Which port? For example: interface g0");
    const there = router
      ? port in device.ports
      : switchPorts(network, device.id).some((one) => one.name === port);
    if (!there)
      return say(
        `There's no port ${port} in use. Plug in a cable first, then look: do show interfaces`,
      );
    return to({ mode: "port", port });
  }
  if (is(a, "hostname", 4) && b) return set((one) => ({ ...one, label: b.slice(0, 20) }));
  if (is(a, "router", 3) && b) {
    if (!router) return say("Routing belongs on a router.");
    if (b !== "rip") return say("This router speaks RIP: write router rip.");
    return to({ mode: "rip" });
  }
  if (session.mode === "rip") {
    if (a === "version" || (a === "no" && is(b, "auto-summary", 2))) return say("");
    const off = a === "no";
    const wanted = off ? c : b;
    if (is(off ? b : a, "network", 3)) {
      if (!wanted || ipToNumber(wanted) === null)
        return say("Write the network: network 192.168.1.0");
      return set((one) => ({
        ...one,
        rip: off
          ? (one.rip ?? []).filter((entry) => entry !== wanted)
          : [...new Set([...(one.rip ?? []), wanted])],
      }));
    }
  }
  if (a === "vlan" && b && !router) return to({ mode: "config", vlan: Number(b) || 1 });
  if (a === "name" && session.vlan) return say("");
  if (a === "ip" && is(b, "route", 2)) {
    if (!router) return say("Routes belong on a router.");
    const prefix = prefixOf(d ?? "");
    if (!c || ipToNumber(c) === null || prefix === null || !e || ipToNumber(e) === null)
      return say(
        "Write: ip route, the network, its mask, and the next router. For example: ip route 192.168.2.0 255.255.255.0 10.0.0.2",
      );
    if (networkOf(ipToNumber(c) ?? 0, prefix) !== ipToNumber(c))
      return say(
        `${c} isn't the start of a /${String(prefix)} network. It would be ${numberToIp(networkOf(ipToNumber(c) ?? 0, prefix))}.`,
      );
    return set((one) => ({
      ...one,
      routes: [
        ...(one.routes ?? []).filter((route) => route.network !== c || route.prefix !== prefix),
        { network: c, prefix, via: e },
      ],
    }));
  }
  if (a === "no" && b === "ip" && is(c, "route", 2)) {
    const prefix = prefixOf(e ?? "");
    if (!(device.routes ?? []).some((route) => route.network === d && route.prefix === prefix))
      return say("There's no such route. Look with: do show ip route");
    return set((one) => ({
      ...one,
      routes: (one.routes ?? []).filter((route) => route.network !== d || route.prefix !== prefix),
    }));
  }
  if (session.mode === "port" && session.port) {
    const port = session.port;
    if (is(a, "no", 2) && is(b, "shutdown", 4))
      return say(`Interface ${port}, changed state to up`);
    if (a === "no" && b === "ip")
      return set((one) => ({ ...one, ports: { ...one.ports, [port]: null } }));
    if (a === "ip" && is(b, "address", 3)) {
      if (!router)
        return say("A switch port has no address. Give it a VLAN: switchport access vlan 10");
      const prefix = prefixOf(d ?? "");
      if (!c || prefix === null) return say("Write: ip address 192.168.1.1 255.255.255.0");
      const problem = portProblem({ ip: c, prefix });
      if (problem) return say(`${problem}.`);
      const overlap = Object.entries(device.ports).find(
        ([name, one]) =>
          name !== port &&
          one &&
          networkOf(ipToNumber(one.ip) ?? 0, Math.min(prefix, one.prefix)) ===
            networkOf(ipToNumber(c) ?? 1, Math.min(prefix, one.prefix)),
      );
      if (overlap)
        return say(
          `${c} overlaps with port ${overlap[0]}. Each port of a router belongs to a network of its own.`,
        );
      return set((one) => ({ ...one, ports: { ...one.ports, [port]: { ip: c, prefix } } }));
    }
    if (is(a, "switchport", 2)) {
      if (router) return say("That's a command for a switch.");
      if (is(b, "mode", 1)) return say("");
      const vlan = Number(e ?? words[3]);
      const wanted = is(b, "access", 1) && is(c, "vlan", 1) ? Number(d) : vlan;
      if (!Number.isInteger(wanted) || wanted < 1 || wanted > 4094)
        return say("Write: switchport access vlan 10. A VLAN has a number from 1 to 4094.");
      const target = switchPorts(network, device.id).find((one) => one.name === port);
      if (!target) return say("There's no such port.");
      if (target.trunk) return say("This port leads to another switch and carries all VLANs.");
      return say(`Port ${port} is in VLAN ${String(wanted)} now.`, {
        world: { tables: noTables(), network: setVlan(network, target.cable, wanted) },
      });
    }
  }
  return say(`“${words.join(" ")}” isn't known here. Type ? for the list.`);
}

export const setVlan = (network: Network, cable: NetCable, vlan: number): Network => ({
  ...network,
  cables: network.cables.map((one) => {
    if (one !== cable) return one;
    const { vlan: _old, ...rest } = one;
    return vlan === 1 ? rest : { ...rest, vlan };
  }),
});

/**
 * A step of a guided lab as one line: “pc1: ping 192.168.1.11” types into a device, “add switch sw1
 * 50 40 Switch 1” and “cable pc1 sw1 10” build, “serve srv
 * page Welcome” sets what a server offers. Used by “Do it for me”, and by the tests that show
 * each lab can be finished.
 */
export function applyLine(world: NetWorld, line: string): NetReply & { device?: string } {
  const typed = /^([\w-]+):\s*(.+)$/.exec(line);
  if (typed) {
    const id = typed[1] ?? "";
    let session = NEW_SESSION;
    let reply: NetReply = { world, session, output: "" };
    const outputs: string[] = [];
    let trace: NetTrace | undefined;
    for (const part of (typed[2] ?? "").split(/\s*;\s*/)) {
      reply = runNet(reply.world, id, session, part);
      session = reply.session;
      if (reply.output) outputs.push(reply.output);
      trace = reply.trace ?? trace;
    }
    return { ...reply, output: outputs.join("\n"), device: id, ...(trace ? { trace } : {}) };
  }
  const [verb, a = "", b = "", x, y, ...label] = line.trim().split(/\s+/);
  const done = (network: Network): NetReply => ({
    world: { tables: noTables(), network: settle(network) },
    session: NEW_SESSION,
    output: "",
  });
  if (verb === "add" && KINDS.includes(a as NetDevice["kind"]))
    return done(
      addDevice(
        world.network,
        a as NetDevice["kind"],
        { x: Number(x), y: Number(y) },
        {
          id: b,
          label: label.join(" ") || b,
        },
      ).network,
    );
  if (verb === "cable") {
    const joined = joinDevices(world.network, a, b, x ? Number(x) : undefined);
    if (typeof joined !== "string") return done(joined);
    return { world, session: NEW_SESSION, output: joined };
  }
  if (verb === "serve") {
    const what = line.trim().split(/\s+/).slice(3);
    const [ip = "", slash = "24"] = (what[0] ?? "").split("/");
    return done(
      changeDevice(world.network, a, (one) =>
        b === "page"
          ? { ...one, page: what.join(" ") }
          : b === "name"
            ? { ...one, names: { ...one.names, [what[0] ?? ""]: what[1] ?? "" } }
            : {
                ...one,
                pool: {
                  from: ip,
                  prefix: Number(slash),
                  ...(what[1] ? { gateway: what[1] } : {}),
                  ...(what[2] ? { dns: what[2] } : {}),
                },
              },
      ),
    );
  }
  if (verb === "cut") return done(cutCable(world.network, a, b));
  return { world, session: NEW_SESSION, output: `Unknown step: ${line}` };
}
