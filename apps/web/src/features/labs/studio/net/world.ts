import {
  applyLine,
  NEW_SESSION,
  noTables,
  runNet,
  type NetReply,
  type NetSession,
} from "@witness/shared/netlab";
import type { LabWorld } from "./net-labs";

export const EMPTY_WORLD: LabWorld = {
  network: { devices: [], cables: [] },
  tables: noTables(),
  log: [],
};

/** A line as the steps look for it: short forms written out, small letters, no http://. */
export function plainLine(line: string): string {
  const words = line
    .trim()
    .toLowerCase()
    .replace(/https?:\/\//g, "")
    .split(/\s+/);
  const full = (word: string | undefined, ...names: string[]) =>
    names.find((name) => word && word.length > 1 && name.startsWith(word)) ?? word ?? "";
  if (words[0] === "do") words.shift();
  words[0] =
    { traceroute: "tracert", open: "curl", start: "curl", ifconfig: "ipconfig" }[words[0] ?? ""] ??
    full(words[0], "show", "ping", "debug");
  if (words[0] === "show") {
    words[1] = full(words[1], "mac", "vlan", "arp", "interfaces");
    if (words[1] === "ip") words[2] = full(words[2], "route", "interface");
  }
  if (words[0] === "curl") words[1] = (words[1] ?? "").replace(/\/$/, "");
  return words.join(" ");
}

export type LabReply = Omit<NetReply, "world"> & { world: LabWorld };

/** One line on one device, noted in the log with how it went. */
export function typeOn(
  world: LabWorld,
  device: string,
  session: NetSession,
  line: string,
): LabReply {
  const reply = runNet(world, device, session, line);
  const plain = plainLine(line);
  const lost =
    (reply.trace && !reply.trace.ok) ||
    (plain.startsWith("nslookup") && !reply.output.includes("Address:"));
  const went = lost ? "no" : "ok";
  return {
    ...reply,
    world: {
      ...reply.world,
      log: [...world.log, `${device} ${plain} ${went}`].slice(-300),
    },
  };
}

/** A line of a guide: typed into a device, part by part, or a change to the drawing. */
export function playLine(
  world: LabWorld,
  line: string,
): LabReply & { device?: string; typed: { line: string; output: string }[] } {
  const found = /^([\w-]+):\s*(.+)$/.exec(line);
  if (!found) {
    const reply = applyLine(world, line);
    return { ...reply, world: { ...reply.world, log: world.log }, typed: [] };
  }
  const device = found[1] ?? "";
  let last: LabReply = { world, session: NEW_SESSION, output: "" };
  let trace: LabReply["trace"];
  let page: LabReply["page"];
  const typed: { line: string; output: string }[] = [];
  for (const part of (found[2] ?? "").split(/\s*;\s*/)) {
    last = typeOn(last.world, device, last.session, part);
    typed.push({ line: part, output: last.output });
    trace = last.trace ?? trace;
    page = last.page ?? page;
  }
  return {
    ...last,
    device,
    typed,
    ...(trace ? { trace } : {}),
    ...(page === undefined ? {} : { page }),
  };
}

/** The network a guide begins with. */
export function startOf(lines: readonly string[]): LabWorld {
  const world = lines.reduce((now, line) => playLine(now, line).world, EMPTY_WORLD);
  return { ...world, tables: noTables(), log: [] };
}
