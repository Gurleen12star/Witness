import {
  BOARD_KINDS,
  ping,
  reached,
  reviewBoard,
  type Block,
  type Board,
  type BoardKind,
  type BoardNeed,
  type NetDevice,
  type NetGoal,
  type Network,
  type NetRoute,
} from "@witness/shared";

/**
 * Drawings written as text.
 *
 * A **board** is what a good drawing holds, and one good drawing:
 *
 *   need data, app: student, learner | A table of students | Without it nobody can enrol
 *   Student [data] -> Enrols [app] : signs up for
 *   Enrols -> Course [data]
 *
 * `need kinds: words | label | why` is found when a box of one of the kinds holds one of the words
 * (no kinds before the colon: any box). A box's kind stands behind it once, the first time.
 *
 * A **network** lists its devices, cables and goals; under `---` the settings of one answer:
 *
 *   build                                   the student may add devices and cables
 *   pc pc1 "Reception" 10,40 192.168.1.10/24 gw 192.168.1.1
 *   pc! pc2 "Boss" 10,20 ?                  no address yet; “!” locks a device
 *   switch sw "Switch" 35,30
 *   router r1 "Router" 60,30 g0=192.168.1.1/24 g1=? route 10.0.0.0/8 via 172.16.0.2
 *   pc1 - sw, sw - r1:g0                    cables, with a router's port behind the colon
 *   goal pc1 > pc2 : The two reach each other        goal pc1 x pc2 : … don't
 *   goal pc2:eth0 in 192.168.1.0/24 : The boss has an address of this network
 */

/* ------------------------------------------------------------------------------- Boards */

const isKind = (value: string): value is BoardKind =>
  (BOARD_KINDS as readonly string[]).includes(value);

/** Boxes in columns, from the ones nothing points at to the last. */
function lay(board: Board): Board {
  const depth = new Map(board.nodes.map((node) => [node.id, 0]));
  // At most as many rounds as boxes, so a circle ends too.
  for (let round = 0; round < board.nodes.length; round += 1)
    for (const { from, to } of board.edges) {
      const next = (depth.get(from) ?? 0) + 1;
      if (next > (depth.get(to) ?? 0) && next < board.nodes.length) depth.set(to, next);
    }
  const columns = new Map<number, string[]>();
  for (const { id } of board.nodes) {
    const at = depth.get(id) ?? 0;
    columns.set(at, [...(columns.get(at) ?? []), id]);
  }
  const order = [...columns.keys()].sort((a, b) => a - b);
  const tallest = Math.max(...[...columns.values()].map((column) => column.length));
  return {
    ...board,
    nodes: board.nodes.map((node) => {
      const column = columns.get(depth.get(node.id) ?? 0) ?? [];
      const row = column.indexOf(node.id);
      return {
        ...node,
        x: order.indexOf(depth.get(node.id) ?? 0) * 250,
        y: Math.round((row + (tallest - column.length) / 2) * 125),
      };
    }),
  };
}

export function parseBoard(lines: readonly string[]): { needs: BoardNeed[]; model: Board } {
  const needs: BoardNeed[] = [];
  const nodes = new Map<string, Board["nodes"][number]>();
  const edges: Board["edges"] = [];
  const box = (raw: string) => {
    const [, text = raw, kind] = /^(.+?) \[(\w+)\]$/.exec(raw.trim()) ?? [];
    const name = text.trim();
    if (kind && !isKind(kind)) throw new Error(`“${raw}”: there's no box called ${kind}`);
    const known = nodes.get(name);
    if (!known) {
      if (!kind || !isKind(kind)) throw new Error(`“${raw}”: a new box needs its kind in [ ]`);
      nodes.set(name, { id: `m${nodes.size + 1}`, kind, text: name, x: 0, y: 0 });
    }
    return nodes.get(name)?.id ?? "";
  };
  for (const line of lines.map((entry) => entry.trim()).filter(Boolean)) {
    if (line.startsWith("need ")) {
      const colon = line.indexOf(":");
      const kinds = line
        .slice(5, colon)
        .split(",")
        .map((kind) => kind.trim());
      const [any = "", label = "", why = ""] = line
        .slice(colon + 1)
        .split("|")
        .map((part) => part.trim());
      if (colon < 0 || !label || !why)
        throw new Error(`“${line}”: need kinds: words | label | why`);
      needs.push({
        kinds: kinds.filter(isKind),
        any: any
          .split(",")
          .map((word) => word.trim())
          .filter(Boolean),
        label,
        why,
      });
      continue;
    }
    const [chain = "", label] = line.split(/ : (?=[^>]*$)/);
    const stops = chain.split(" -> ").map(box);
    stops.slice(1).forEach((to, i) => {
      const last = i === stops.length - 2;
      edges.push({
        id: `l${edges.length + 1}`,
        from: stops[i] ?? "",
        to,
        ...(label && last ? { label: label.trim() } : {}),
      });
    });
  }
  const model = lay({ nodes: [...nodes.values()], edges });
  const { needs: met, loose } = reviewBoard(model, needs);
  const missing = met.filter((need) => !need.found).map((need) => need.label);
  if (!needs.length || missing.length || loose.length)
    throw new Error(
      `the model drawing misses ${[...missing, ...loose.map((name) => `an arrow at ${name}`)].join(", ") || "its needs"}`,
    );
  return { needs, model };
}

export function parseBoardBlock(lines: string[], note: string, id: string): Block {
  const [, subject = "", prompt = ""] = /^(tables|classes|system) (.+)$/.exec(note) ?? [];
  if (!prompt) throw new Error("a board begins with tables, classes or system, then its task");
  return {
    type: "board",
    id,
    subject: subject as "tables" | "classes" | "system",
    prompt,
    ...parseBoard(lines),
  };
}

/* ----------------------------------------------------------------------------- Networks */

const address = (text: string) => {
  if (text === "?") return null;
  const [ip = "", prefix = ""] = text.split("/");
  if (!prefix) throw new Error(`“${text}”: an address is 10.0.0.1/24, or ?`);
  return { ip, prefix: Number(prefix) };
};

/** The settings behind a device: `g0=10.0.0.1/24 gw 10.0.0.1 route 0.0.0.0/0 via 10.0.0.2`. */
function settings(device: NetDevice, text: string): NetDevice {
  const next: NetDevice = { ...device, ports: { ...device.ports } };
  const words = text.split(/\s+/).filter(Boolean);
  const routes: NetRoute[] = [];
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i] ?? "";
    if (word === "gw") next.gateway = words[++i] ?? "";
    else if (word === "route") {
      const [network = "", prefix = ""] = (words[++i] ?? "").split("/");
      if (words[++i] !== "via") throw new Error(`“${text}”: route 10.0.0.0/8 via 10.1.0.2`);
      routes.push({ network, prefix: Number(prefix), via: words[++i] ?? "" });
    } else {
      const [port = "", value] = word.includes("=") ? word.split("=") : ["eth0", word];
      next.ports[port] = address(value ?? "?");
    }
  }
  return routes.length ? { ...next, routes } : next;
}

export function parseNetwork(lines: string[], note: string): Extract<Block, { type: "network" }> {
  const [title = "", prompt = ""] = note.split(" | ");
  if (!prompt) throw new Error("a network is named “Title | What to do”");
  let devices: NetDevice[] = [];
  const cables: Network["cables"] = [];
  const goals: NetGoal[] = [];
  let build = false;
  let answer: NetDevice[] | null = null;
  for (const line of lines.map((entry) => entry.trim()).filter(Boolean)) {
    const made = /^(pc|server|switch|router)(!?) (\w+) "([^"]+)" (\d+),(\d+)\s*(.*)$/.exec(line);
    const goal = /^goal (\w+)(?::(\w+))? (>|x|in) (\S+) : (.+)$/.exec(line);
    if (line === "---") answer = devices.map((device) => ({ ...device }));
    else if (line === "build") build = true;
    else if (answer) {
      const [id = "", ...rest] = line.split(" ");
      if (!answer.some((device) => device.id === id)) throw new Error(`“${line}”: no such device`);
      answer = answer.map((device) =>
        device.id === id ? settings(device, rest.join(" ")) : device,
      );
    } else if (made) {
      const [, kind, lock, id = "", label = "", x, y, rest = ""] = made;
      const device: NetDevice = {
        id,
        kind: kind as NetDevice["kind"],
        label,
        x: Number(x),
        y: Number(y),
        ports: kind === "pc" || kind === "server" ? { eth0: null } : {},
        ...(lock ? { locked: true } : {}),
      };
      devices = [...devices, settings(device, rest)];
    } else if (goal) {
      const [, from = "", port, sign, to = "", label = ""] = goal;
      if (sign === "in") {
        const [network = "", prefix = ""] = to.split("/");
        goals.push({
          kind: "inside",
          device: from,
          port: port ?? "eth0",
          network,
          prefix: Number(prefix),
          label,
        });
      } else goals.push({ kind: "ping", from, to, works: sign === ">", label });
    } else if (line.includes(" - "))
      for (const cable of line.split(",")) {
        const [a = "", b = ""] = cable.split(" - ").map((end) => end.trim());
        const [aId = "", aPort] = a.split(":");
        const [bId = "", bPort] = b.split(":");
        for (const id of [aId, bId])
          if (!devices.some((device) => device.id === id)) throw new Error(`a cable to ${id}?`);
        cables.push({ a: aId, ...(aPort ? { aPort } : {}), b: bId, ...(bPort ? { bPort } : {}) });
      }
    else throw new Error(`“${line}” isn't a device, a cable or a goal`);
  }
  const network = { devices, cables };
  if (!goals.length) throw new Error(`${title}: a network needs a goal`);
  if (answer) {
    const solved = { devices: answer, cables };
    for (const goal of goals)
      if (!reached(solved, goal))
        throw new Error(
          `${title}: the answer doesn't reach “${goal.label}”${goal.kind === "ping" ? `: ${ping(solved, goal.from, goal.to).why}` : ""}`,
        );
    if (goals.every((goal) => reached(network, goal))) throw new Error(`${title}: already solved`);
  }
  return {
    type: "network",
    title,
    prompt,
    network,
    goals,
    ...(build ? { build } : {}),
    ...(answer ? { answer: { devices: answer, cables } } : {}),
  };
}
