import {
  neighbours,
  networkOf,
  ipToNumber,
  numberToIp,
  portProblem,
  sameNetwork,
  wayFrom,
  type NetDevice,
  type NetPort,
  type Network,
} from "../engines/net.js";

/** What devices have learned so far: addresses by ARP, and a switch's ports by watching senders. */
export type NetTables = {
  /** Device → IP address → MAC address. */
  arp: Record<string, Record<string, string>>;
  /** Switch → “vlan mac” → the neighbour its port leads to. */
  mac: Record<string, Record<string, string>>;
};
export const noTables = (): NetTables => ({ arp: {}, mac: {} });

/** What a frame carries right now, layer by layer. */
export type NetFrame = {
  from: string;
  to: string;
  source: string;
  target: string;
  ttl?: number;
  says: string;
};
export type NetStep = {
  /** Which device this step is about. */
  at: string;
  /** Cables something moves over in this step, in the order it happens; empty for a thought. */
  moves: { from: string; to: string; wave: number }[];
  title: string;
  text: string;
  tone: "think" | "ask" | "move" | "good" | "bad";
  frame?: NetFrame;
  /** What the devices know after this step. */
  tables: NetTables;
  /** A question a teacher would ask here, with its answers; the first one is right. */
  ask?: { question: string; options: string[]; why: string };
};
export type NetTrace = { ok: boolean; why: string; steps: NetStep[]; tables: NetTables };

const EVERYONE = "ff:ff:ff:ff:ff:ff";
const hex = (n: number) => n.toString(16).padStart(2, "0");
/** A made-up hardware address, always the same for the same port. */
export function macOf(network: Network, device: string, port = "eth0"): string {
  const at = network.devices.findIndex((entry) => entry.id === device);
  const mine = Object.keys(network.devices[at]?.ports ?? {}).indexOf(port);
  return `02:00:00:00:${hex(at + 10)}:${hex(Math.max(0, mine) + 1)}`;
}
const labelOf = (network: Network, id: string) =>
  network.devices.find((entry) => entry.id === id)?.label ?? id;
const copy = (tables: NetTables): NetTables => ({
  arp: Object.fromEntries(Object.entries(tables.arp).map(([id, rows]) => [id, { ...rows }])),
  mac: Object.fromEntries(Object.entries(tables.mac).map(([id, rows]) => [id, { ...rows }])),
});
const firstPort = (device: NetDevice | undefined): NetPort =>
  Object.values(device?.ports ?? {}).find(Boolean) ?? null;
const networkName = (port: NonNullable<NetPort>) =>
  `${numberToIp(networkOf(ipToNumber(port.ip) ?? 0, port.prefix))}/${String(port.prefix)}`;

/** The VLAN of a device's port on its first switch. */
function vlanOf(network: Network, device: string, port: string): number {
  const cable = network.cables.find(
    (one) =>
      (one.a === device && (one.aPort ?? "eth0") === port) ||
      (one.b === device && (one.bPort ?? "eth0") === port),
  );
  return cable?.vlan ?? 1;
}

/** Everything one conversation needs: it adds steps and remembers what devices learn. */
class Tracer {
  readonly steps: NetStep[] = [];
  tables: NetTables;
  private asked = new Set<string>();
  constructor(
    readonly network: Network,
    tables: NetTables,
  ) {
    this.tables = copy(tables);
  }
  name(id: string) {
    return labelOf(this.network, id);
  }
  add(step: Omit<NetStep, "tables">) {
    this.steps.push({ ...step, tables: copy(this.tables) });
  }
  /** A question, but each kind only once in a trace: asked twice it's a nuisance. */
  once(kind: string, ask: NonNullable<NetStep["ask"]>): { ask?: NonNullable<NetStep["ask"]> } {
    if (this.asked.has(kind)) return {};
    this.asked.add(kind);
    return { ask };
  }

  /** A switch notes which port a sender is behind. True when that was news. */
  private learn(id: string, vlan: number, mac: string, from: string): boolean {
    const table = (this.tables.mac[id] ??= {});
    const key = `${String(vlan)} ${mac}`;
    const isNew = table[key] !== from;
    table[key] = from;
    return isNew;
  }

  /** “Who has this address?”, to everyone on the wire, and the answer to the one who asked. */
  private resolve(here: NetDevice, port: string, ip: string) {
    const known = this.tables.arp[here.id]?.[ip];
    const found = neighbours(this.network, here.id, port);
    const owners = found.filter((entry) => entry.device.ports[entry.port]?.ip === ip);
    const [owner, twin] = owners;
    if (known && owner && !twin && known === macOf(this.network, owner.device.id, owner.port))
      return owner;
    const mine = macOf(this.network, here.id, port);
    const own = here.ports[port]?.ip ?? "";
    const vlan = vlanOf(this.network, here.id, port);
    this.add({
      at: here.id,
      moves: [],
      title: `${here.label} doesn't know the MAC address of ${ip}`,
      text: `An IP address says who should get the packet. The cable needs a MAC address, the number built into a network card. The ARP table of ${here.label} has no entry for ${ip}, so it has to ask first.`,
      tone: "think",
    });
    const moves: NetStep["moves"] = [];
    const drawn = new Set<string>();
    for (const entry of found) {
      const way = [here.id, ...entry.through, entry.device.id];
      way.slice(1).forEach((to, i) => {
        const from = way[i] ?? here.id;
        if (drawn.has(`${from}>${to}`)) return;
        drawn.add(`${from}>${to}`);
        moves.push({ from, to, wave: i });
        if (this.network.devices.find((one) => one.id === to)?.kind === "switch")
          this.learn(to, vlan, mine, from);
      });
    }
    // A switch at the end of a wire with nobody else on it still hears the question.
    if (!moves.length) {
      const cable = this.network.cables.find(
        (one) =>
          (one.a === here.id && (one.aPort ?? "eth0") === port) ||
          (one.b === here.id && (one.bPort ?? "eth0") === port),
      );
      const other = cable ? (cable.a === here.id ? cable.b : cable.a) : null;
      if (!other) {
        this.add({
          at: here.id,
          moves: [],
          title: "There's no cable",
          text: `${here.label} has nothing plugged in at ${port}, so its question goes nowhere.`,
          tone: "bad",
        });
        return `${here.label} isn't connected to anything`;
      }
      moves.push({ from: here.id, to: other, wave: 0 });
    }
    const switched = moves.some(
      (move) => this.network.devices.find((one) => one.id === move.to)?.kind === "switch",
    );
    this.add({
      at: here.id,
      moves,
      title: `ARP request: “Who has ${ip}? Tell ${own}”`,
      text: `The frame goes to ${EVERYONE}, which means everybody on this wire.${switched ? " A switch sends such a frame out of every other port, and notes behind which port the sender sits." : ""} A router never passes it on: that's why ARP works only inside one network.`,
      tone: "ask",
      frame: { from: mine, to: EVERYONE, source: own, target: ip, says: `Who has ${ip}?` },
      ...this.once("arp", {
        question: "Why does this question go to everyone?",
        options: [
          "Because the sender doesn't know the MAC address yet",
          "Because the switch is broken",
          "Because the packet is too large for one device",
        ],
        why: "The sender knows only the IP address. It can't write the right MAC address on the frame, so it writes the address that everybody listens to.",
      }),
    });
    if (!owner) {
      const other = this.network.devices.find((device) =>
        Object.values(device.ports).some((one) => one?.ip === ip),
      );
      this.add({
        at: here.id,
        moves: [],
        title: "Nobody answers",
        text: other
          ? `${other.label} has ${ip}, but it isn't on this wire${found.length ? "" : ", or its switch port is in another VLAN"}. Look at the cables and at the VLANs.`
          : `No device on this wire has the address ${ip}. Look for a typing mistake in an address, or in the gateway.`,
        tone: "bad",
      });
      return `${here.label} asked “who has ${ip}?” and nobody on that wire answered`;
    }
    if (twin) {
      this.add({
        at: here.id,
        moves: [],
        title: "Two devices answer",
        text: `${owner.device.label} and ${twin.device.label} both have ${ip}. Every address may be used once only. Change one of them.`,
        tone: "bad",
      });
      return `${ip} is used twice: ${owner.device.label} and ${twin.device.label}`;
    }
    const theirs = macOf(this.network, owner.device.id, owner.port);
    const back = [owner.device.id, ...[...owner.through].reverse(), here.id];
    back.slice(1, -1).forEach((id, i) => this.learn(id, vlan, theirs, back[i] ?? ""));
    (this.tables.arp[here.id] ??= {})[ip] = theirs;
    (this.tables.arp[owner.device.id] ??= {})[own] = mine;
    this.add({
      at: owner.device.id,
      moves: back.slice(1).map((to, i) => ({ from: back[i] ?? "", to, wave: i })),
      title: `ARP reply: “${ip} is at ${theirs}”`,
      text: `Only ${owner.device.label} has this address, so only it answers, straight to the one who asked. Both write the pair into their ARP tables and won't have to ask again soon.`,
      tone: "ask",
      frame: { from: theirs, to: mine, source: ip, target: own, says: `${ip} is at ${theirs}` },
    });
    return owner;
  }

  /**
   * Takes a packet from a device to an address, hop by hop. Returns why it stopped, or null when it
   * arrived.
   */
  deliver(
    from: NetDevice,
    target: string,
    says: string,
  ): { why: string | null; at: string; hops: string[] } {
    let here = from;
    let ttl = 64;
    const source = firstPort(from)?.ip ?? "";
    const visited = new Map<string, number>();
    const hops: string[] = [];
    for (let turn = 0; turn < 16; turn += 1) {
      if (Object.values(here.ports).some((port) => port?.ip === target))
        return { why: null, at: here.id, hops };
      if (here !== from && here.kind !== "router") {
        this.add({
          at: here.id,
          moves: [],
          title: `${here.label} throws the packet away`,
          text: `The packet is for ${target}, and that isn't ${here.label}. A computer doesn't pass on what belongs to others: only a router does.`,
          tone: "bad",
        });
        return {
          why: `${here.label} isn't ${target} and doesn't pass packets on`,
          at: here.id,
          hops,
        };
      }
      const way = wayFrom(here, target);
      if (typeof way === "string") {
        this.add({
          at: here.id,
          moves: [],
          title: here.kind === "router" ? "No route" : "No way out",
          text: `${way}.${here.kind === "router" ? " A router throws away what it has no route for. Give it one, or a default route 0.0.0.0/0." : ""}`,
          tone: "bad",
        });
        return { why: way, at: here.id, hops };
      }
      const mine = here.ports[way.port];
      const straight = way.next === target;
      const seen = (visited.get(here.id) ?? 0) + 1;
      visited.set(here.id, seen);
      if (seen === 3) {
        this.add({
          at: here.id,
          moves: [],
          title: "Round and round",
          text: `The packet is at ${here.label} for the third time. Two routes point at each other. Each router takes 1 off the TTL, and at 0 the packet is thrown away: without the TTL it would circle for ever.`,
          tone: "bad",
        });
        return {
          why: "The packet went round in a circle until its TTL ran out. Two routes point at each other",
          at: here.id,
          hops,
        };
      }
      if (here.kind === "router") {
        ttl -= 1;
        this.add({
          at: here.id,
          moves: [],
          title: straight
            ? `${here.label}: ${target} is on my own network`
            : `${here.label} looks in its routing table`,
          text: straight
            ? `Its port ${way.port} is in ${mine ? networkName(mine) : "this network"}, and ${target} lies inside. The router takes the old frame off, lowers the TTL to ${String(ttl)} and puts the packet into a new frame.`
            : `The best route to ${target} is the one with the longest matching prefix. It points to ${way.next}, out of ${way.port}. The old frame comes off, the TTL drops to ${String(ttl)}, a new frame goes on.`,
          tone: "think",
          ...this.once("router", {
            question: "What stays the same when a packet crosses a router?",
            options: [
              "The IP addresses of sender and receiver",
              "The MAC addresses on the frame",
              "The TTL",
            ],
            why: "The IP packet keeps its two addresses for the whole way. MAC addresses count only on one wire, so every router writes new ones, and it lowers the TTL by 1.",
          }),
        });
      } else if (mine) {
        this.add({
          at: here.id,
          moves: [],
          title: straight
            ? `${target} is on my own network`
            : `${target} is somewhere else: to the gateway`,
          text: straight
            ? `${here.label} is ${mine.ip}/${String(mine.prefix)}, so everything in ${networkName(mine)} is on its own wire. ${target} is, so the frame can go straight there.`
            : `${here.label} is ${mine.ip}/${String(mine.prefix)}, its own network is ${networkName(mine)}. ${target} lies outside, so the packet goes to the default gateway ${way.next}, a router.`,
          tone: "think",
          ...this.once("own", {
            question: `How does ${here.label} know whether ${target} is on its own network?`,
            options: [
              "It compares the network parts, using its mask",
              "It asks the switch",
              "It tries to reach it and waits",
            ],
            why: `The mask /${String(mine.prefix)} says how many bits name the network. ${here.label} compares these bits of its own address with those of ${target}. No packet is needed for that.`,
          }),
        });
      }
      const next = this.resolve(here, way.port, way.next);
      if (typeof next === "string") return { why: next, at: here.id, hops };
      const vlan = vlanOf(this.network, here.id, way.port);
      const [out, into] = [
        macOf(this.network, here.id, way.port),
        macOf(this.network, next.device.id, next.port),
      ];
      const line = [here.id, ...next.through, next.device.id];
      line.slice(1).forEach((to, i) => {
        const left = line[i] ?? "";
        const isSwitch = this.network.devices.find((one) => one.id === left)?.kind === "switch";
        const news = i > 0 && isSwitch ? this.learn(left, vlan, out, line[i - 1] ?? "") : false;
        const knows = this.tables.mac[left]?.[`${String(vlan)} ${into}`];
        this.add({
          at: left,
          moves: [{ from: left, to, wave: 0 }],
          title: `${this.name(left)} → ${this.name(to)}`,
          text: isSwitch
            ? `${this.name(left)} reads the MAC address ${into} on the frame.${knows ? ` Its table says: behind the port to ${this.name(to)}. So the frame goes out there and nowhere else.` : " It isn't in the table yet, so the frame goes out of every port."}${news ? " It also notes where the sender sits." : ""}`
            : `The packet from ${source} to ${target} leaves in a frame addressed to ${into}, the card of ${next.device.label}.`,
          tone: "move",
          frame: { from: out, to: into, source, target, ttl, says },
          ...(isSwitch
            ? this.once("switch", {
                question: "What does a switch look at to choose the port?",
                options: [
                  "The MAC address of the receiver",
                  "The IP address of the receiver",
                  "The name of the website",
                ],
                why: "A switch works on layer 2. It never opens the IP packet: it looks up the receiver's MAC address in its table.",
              })
            : {}),
        });
      });
      hops.push(next.device.id);
      here = next.device;
    }
    return { why: "The packet went round in a circle until its TTL ran out", at: here.id, hops };
  }
}

function ends(network: Network, fromId: string): NetDevice | undefined {
  return network.devices.find((device) => device.id === fromId);
}
function start(network: Network, tables: NetTables, from: NetDevice | undefined) {
  const tracer = new Tracer(network, tables);
  const problem = from ? portProblem(firstPort(from)) : "There's no such device";
  if (from && problem)
    tracer.add({
      at: from.id,
      moves: [],
      title: `${from.label} can't send yet`,
      text: `${problem}. Give it an address and a mask first.`,
      tone: "bad",
    });
  return { tracer, problem: from && problem ? `${from.label}: ${lower(problem)}` : problem };
}
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const stopped = (tracer: Tracer, why: string): NetTrace => ({
  ok: false,
  why,
  steps: tracer.steps,
  tables: tracer.tables,
});

/** A ping to an address, one step at a time, there and back. */
export function tracePing(
  network: Network,
  fromId: string,
  target: string,
  tables: NetTables = noTables(),
): NetTrace & { hops: string[] } {
  const from = ends(network, fromId);
  const { tracer, problem } = start(network, tables, from);
  if (!from || problem) return { ...stopped(tracer, problem ?? ""), hops: [] };
  if (ipToNumber(target) === null)
    return { ...stopped(tracer, `${target || "Nothing"} isn't an IPv4 address`), hops: [] };
  tracer.add({
    at: from.id,
    moves: [],
    title: `${from.label} wants to reach ${target}`,
    text: "A ping is a small ICMP message, “echo request”. If the other side is there, it sends an “echo reply” back. Let's follow it one step at a time.",
    tone: "think",
  });
  const there = tracer.deliver(from, target, "Echo request");
  if (there.why !== null) return { ...stopped(tracer, there.why), hops: there.hops };
  const to = ends(network, there.at);
  const mine = firstPort(from)?.ip ?? "";
  if (!to || to === from) {
    tracer.add({
      at: from.id,
      moves: [],
      title: "That's me",
      text: `${target} is ${from.label}'s own address. The answer comes from inside, nothing leaves the machine.`,
      tone: "good",
    });
    return {
      ok: true,
      why: `${from.label} answered itself`,
      steps: tracer.steps,
      tables: tracer.tables,
      hops: [],
    };
  }
  tracer.add({
    at: to.id,
    moves: [],
    title: `${to.label} got it, and answers`,
    text: `The packet is for ${target}: that's ${to.label}. Now the way back begins, and it's a way of its own: ${to.label} looks at its own mask and gateway to reach ${mine}.`,
    tone: "good",
    ...tracer.once("back", {
      question: "The request arrived. Is the ping sure to work now?",
      options: [
        "No: the reply needs a way back of its own",
        "Yes: the reply takes the same way by itself",
        "Yes: only the request can get lost",
      ],
      why: "The other side decides by itself where the reply goes. A missing gateway or route there loses the reply, and the ping fails although the request arrived.",
    }),
  });
  const back = tracer.deliver(to, mine, "Echo reply");
  if (back.why !== null)
    return {
      ...stopped(tracer, `The request arrived, but the answer didn't come back. ${back.why}`),
      hops: there.hops,
    };
  tracer.add({
    at: from.id,
    moves: [],
    title: "The reply is here",
    text: `${from.label} has its answer from ${target}. Send the same ping again: it takes fewer steps, because the tables are filled now.`,
    tone: "good",
  });
  return {
    ok: true,
    why: `${to.label} answered from ${target}`,
    steps: tracer.steps,
    tables: tracer.tables,
    hops: there.hops,
  };
}

/** Opens a website by its name: DNS, the three steps of TCP, the request, and the page. */
export function traceVisit(
  network: Network,
  fromId: string,
  name: string,
  tables: NetTables = noTables(),
): NetTrace & { page: string | null; address: string | null } {
  const from = ends(network, fromId);
  const { tracer, problem } = start(network, tables, from);
  const lost = (why: string, address: string | null = null) => ({
    ...stopped(tracer, why),
    page: null,
    address,
  });
  if (!from || problem) return lost(problem ?? "");
  const host = name
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
  const mine = firstPort(from)?.ip ?? "";
  let address = ipToNumber(host) === null ? null : host;
  if (address === null) {
    tracer.add({
      at: from.id,
      moves: [],
      title: `What's the address of ${host || "nothing"}?`,
      text: "People use names, packets need numbers. The browser asks the name server, DNS, before it can do anything else.",
      tone: "think",
      ...tracer.once("dns", {
        question: "Which comes first when you open a website by its name?",
        options: [
          "Asking DNS for the address",
          "The TCP handshake with the server",
          "The HTTP request",
        ],
        why: "Without an address there's nobody to shake hands with. That's why a dead name server looks like a dead internet.",
      }),
    });
    if (!from.dns) {
      tracer.add({
        at: from.id,
        moves: [],
        title: "No name server is set",
        text: `${from.label} doesn't know whom to ask. Set its DNS server, or open the page by its IP address.`,
        tone: "bad",
      });
      return lost(`${from.label} has no DNS server set`);
    }
    const asked = tracer.deliver(from, from.dns, `DNS: address of ${host}?`);
    if (asked.why !== null) return lost(`The name server can't be reached. ${asked.why}`);
    const server = ends(network, asked.at);
    address = server?.names?.[host] ?? null;
    tracer.add({
      at: asked.at,
      moves: [],
      title: address
        ? `${tracer.name(asked.at)}: ${host} is ${address}`
        : `${tracer.name(asked.at)} doesn't know ${host}`,
      text: address
        ? "The record of a name with its IPv4 address is called an A record. The answer goes back to the one who asked, usually in a single UDP packet."
        : "There's no record with this name on the server. Add one, or check the spelling.",
      tone: address ? "good" : "bad",
    });
    const told = server ? tracer.deliver(server, mine, `DNS: ${address ?? "not found"}`) : null;
    if (told && told.why !== null) return lost(`The DNS answer didn't come back. ${told.why}`);
    if (!address) return lost(`${host} isn't known to the name server`);
  }
  const say = (text: string, back = false) => {
    const target = ends(network, serverId);
    return tracer.deliver(back && target ? target : from, back ? mine : (address ?? ""), text);
  };
  let serverId = "";
  const syn = say("TCP: SYN");
  if (syn.why !== null) return lost(`The server can't be reached. ${syn.why}`, address);
  serverId = syn.at;
  const server = ends(network, serverId);
  if (!server?.page) {
    tracer.add({
      at: serverId,
      moves: [],
      title: "Nobody listens on port 80",
      text: `${tracer.name(serverId)} is there, but runs no web server. It answers with RST, and the browser says “connection refused”.`,
      tone: "bad",
    });
    return lost(
      `${tracer.name(serverId)} refused the connection: no web server runs there`,
      address,
    );
  }
  tracer.add({
    at: serverId,
    moves: [],
    title: "SYN arrived: a wish to talk",
    text: "The client has sent the number it starts counting from. The server says yes with its own number: SYN and ACK in one.",
    tone: "think",
  });
  const ack = say("TCP: SYN + ACK", true);
  if (ack.why !== null) return lost(`The answer didn't come back. ${ack.why}`, address);
  const get = say("TCP: ACK, then GET /");
  if (get.why !== null) return lost(get.why, address);
  tracer.add({
    at: serverId,
    moves: [],
    title: "The connection stands, and the request is here",
    text: "Three messages were needed: SYN, SYN + ACK, ACK. Now both sides know that both ways work and where counting starts. The last one brings the request along: GET /.",
    tone: "good",
    ...tracer.once("tcp", {
      question: "Why does TCP need three messages to begin?",
      options: [
        "So that each side knows its own messages get through",
        "To send the page three times, for safety",
        "Because DNS, TCP and HTTP need one each",
      ],
      why: "After SYN and SYN + ACK the client knows both ways work. The server knows it only after the third message.",
    }),
  });
  const page = say(`HTTP: 200 OK, the page`, true);
  if (page.why !== null) return lost(page.why, address);
  tracer.add({
    at: from.id,
    moves: [],
    title: "The page is here",
    text: `The browser shows it. Behind one click there were a DNS question, a handshake and an HTTP answer. With https a TLS handshake would come before the request.`,
    tone: "good",
  });
  return {
    ok: true,
    why: `${tracer.name(serverId)} sent the page`,
    steps: tracer.steps,
    tables: tracer.tables,
    page: server.page,
    address,
  };
}

/** Asks for an address by DHCP: discover, offer, request, acknowledge. */
export function traceLease(
  network: Network,
  fromId: string,
  tables: NetTables = noTables(),
): NetTrace & { network: Network } {
  const from = ends(network, fromId);
  const tracer = new Tracer(network, tables);
  const lost = (why: string) => ({ ...stopped(tracer, why), network });
  if (!from || from.kind === "switch") return lost("There's no such device");
  const port = Object.keys(from.ports)[0] ?? "eth0";
  const near = neighbours(network, from.id, port);
  const moves: NetStep["moves"] = [];
  const drawn = new Set<string>();
  for (const entry of near) {
    const way = [from.id, ...entry.through, entry.device.id];
    way.slice(1).forEach((to, i) => {
      const key = `${way[i] ?? ""}>${to}`;
      if (!drawn.has(key)) moves.push({ from: way[i] ?? "", to, wave: i });
      drawn.add(key);
    });
  }
  const mine = macOf(network, from.id, port);
  tracer.add({
    at: from.id,
    moves,
    title: "DISCOVER: “Is there a DHCP server?”",
    text: `${from.label} has no address yet, so it sends from 0.0.0.0 to everybody. It can't know who lends addresses here.`,
    tone: "ask",
    frame: {
      from: mine,
      to: EVERYONE,
      source: "0.0.0.0",
      target: "255.255.255.255",
      says: "DHCP discover",
    },
    ...tracer.once("dhcp", {
      question: "Why does the first DHCP message go to everybody?",
      options: [
        "The computer has no address and doesn't know the server",
        "So that all computers get the same address",
        "Because DHCP uses TCP",
      ],
      why: "A new computer knows nothing about this network. A broadcast is the only thing it can send. It uses UDP: a TCP handshake would need an address.",
    }),
  });
  const helper = near.find((entry) => entry.device.pool);
  const pool = helper?.device.pool;
  if (!helper || !pool) {
    tracer.add({
      at: from.id,
      moves: [],
      title: "No offer comes",
      text: "Nobody on this wire lends addresses. After a while the computer gives itself one from 169.254.0.0/16, and nothing works.",
      tone: "bad",
    });
    return lost("No DHCP server answered");
  }
  const used = new Set(
    network.devices
      .filter((device) => device.id !== from.id)
      .flatMap((device) => Object.values(device.ports).map((one) => one?.ip)),
  );
  let next = ipToNumber(pool.from) ?? 0;
  while (used.has(numberToIp(next)) && sameNetwork(numberToIp(next), pool.from, pool.prefix))
    next += 1;
  const ip = numberToIp(next);
  const lent = { ip, prefix: pool.prefix };
  if (portProblem(lent)) {
    tracer.add({
      at: helper.device.id,
      moves: [],
      title: "The pool is empty",
      text: "Every address the server may lend is in use.",
      tone: "bad",
    });
    return lost("The DHCP server has no address left");
  }
  const back = [helper.device.id, ...[...helper.through].reverse(), from.id];
  const own = helper.device.ports[helper.port]?.ip ?? "";
  const line = (way: string[]) =>
    way.slice(1).map((to, i) => ({ from: way[i] ?? "", to, wave: i }));
  tracer.add({
    at: helper.device.id,
    moves: line(back),
    title: `OFFER: “You can have ${ip}”`,
    text: `${helper.device.label} takes the first free address of its pool and offers it, with the mask, the gateway and the name server.`,
    tone: "ask",
    frame: {
      from: macOf(network, helper.device.id, helper.port),
      to: mine,
      source: own,
      target: ip,
      says: "DHCP offer",
    },
  });
  tracer.add({
    at: from.id,
    moves,
    title: `REQUEST: “I'll take ${ip}”`,
    text: "Again to everybody: if there were two servers, the other one now knows that its offer wasn't taken.",
    tone: "ask",
    frame: {
      from: mine,
      to: EVERYONE,
      source: "0.0.0.0",
      target: "255.255.255.255",
      says: "DHCP request",
    },
  });
  tracer.add({
    at: helper.device.id,
    moves: line(back),
    title: "ACK: “It's yours”",
    text: `The address is lent for a time, the lease. ${from.label} now uses ${ip}/${String(pool.prefix)}${pool.gateway ? `, gateway ${pool.gateway}` : ""}${pool.dns ? `, DNS ${pool.dns}` : ""}. The four messages are called DORA: discover, offer, request, acknowledge.`,
    tone: "good",
    frame: {
      from: macOf(network, helper.device.id, helper.port),
      to: mine,
      source: own,
      target: ip,
      says: "DHCP ack",
    },
  });
  const { gateway: _old, dns: _dns, ...rest } = from;
  const device: NetDevice = {
    ...rest,
    ports: { ...from.ports, [port]: lent },
    ...(pool.gateway ? { gateway: pool.gateway } : {}),
    ...(pool.dns ? { dns: pool.dns } : {}),
  };
  return {
    ok: true,
    why: `${from.label} got ${ip}/${String(pool.prefix)}`,
    steps: tracer.steps,
    tables: tracer.tables,
    network: {
      ...network,
      devices: network.devices.map((entry) => (entry.id === from.id ? device : entry)),
    },
  };
}
