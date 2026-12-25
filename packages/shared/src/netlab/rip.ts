import {
  ipToNumber,
  neighbours,
  networkOf,
  numberToIp,
  portProblem,
  type NetDevice,
  type NetRoute,
  type Network,
} from "../engines/net.js";
import { noTables, type NetStep, type NetTables, type NetTrace } from "./trace.js";

/** RIP gives up at 16: that far away counts as unreachable. */
const FAR = 16;
type Learned = NetRoute & { hops: number };
type Told = { from: string; to: string; routes: Learned[] };

const start = (ip: string, prefix: number) => numberToIp(networkOf(ipToNumber(ip) ?? 0, prefix));
const keyOf = (route: { network: string; prefix: number }) =>
  `${route.network}/${String(route.prefix)}`;

/** The ports of a router that take part: those inside a network it was told to announce. */
function ripPorts(device: NetDevice) {
  return Object.entries(device.ports).flatMap(([name, port]) => {
    if (!port || portProblem(port)) return [];
    const own = start(port.ip, port.prefix);
    const on = device.rip?.some((wanted) => {
      if (wanted === own) return true;
      // As on real routers, 10.0.0.0 stands for the whole class A block, 172.16.0.0 for a B.
      const first = Number(wanted.split(".")[0]);
      const prefix = first < 128 ? 8 : first < 192 ? 16 : 24;
      return start(wanted, prefix) === wanted && start(port.ip, prefix) === wanted;
    });
    return on ? [{ name, port, own }] : [];
  });
}

/** Lets the routers talk until nobody learns anything new. Gives each round of messages. */
function talk(network: Network): { tables: Map<string, Learned[]>; rounds: Told[][] } {
  const routers = network.devices.filter(
    (device) => device.kind === "router" && device.rip?.length,
  );
  const tables = new Map<string, Learned[]>(routers.map((router) => [router.id, []]));
  const byId = new Map(routers.map((router) => [router.id, router]));
  const rounds: Told[][] = [];
  for (let round = 0; round < FAR; round += 1) {
    const told: Told[] = [];
    const before = new Map([...tables].map(([id, rows]) => [id, rows.map((row) => ({ ...row }))]));
    let news = false;
    for (const router of routers)
      for (const { name, port } of ripPorts(router)) {
        const own = ripPorts(router)
          .filter((one) => one.name !== name)
          .map((one) => ({ network: one.own, prefix: one.port.prefix, hops: 0 }));
        for (const near of neighbours(network, router.id, name)) {
          const other = byId.get(near.device.id);
          if (!other || !ripPorts(other).some((one) => one.name === near.port)) continue;
          // What was learned from this neighbour isn't told back to it: split horizon.
          const known = (before.get(router.id) ?? []).filter(
            (row) => row.via !== other.ports[near.port]?.ip,
          );
          const routes = [...own, ...known]
            .map((row) => ({
              network: row.network,
              prefix: row.prefix,
              via: port.ip,
              hops: row.hops + 1,
            }))
            .filter((row) => row.hops < FAR);
          const mine = new Set(
            Object.values(other.ports).flatMap((one) =>
              one && !portProblem(one)
                ? [`${start(one.ip, one.prefix)}/${String(one.prefix)}`]
                : [],
            ),
          );
          const table = tables.get(other.id) ?? [];
          for (const route of routes) {
            if (mine.has(keyOf(route))) continue;
            const old = table.find((row) => keyOf(row) === keyOf(route));
            if (old && old.hops <= route.hops) continue;
            if (old) table.splice(table.indexOf(old), 1);
            table.push(route);
            news = true;
          }
          if (routes.length) told.push({ from: router.id, to: other.id, routes });
        }
      }
    if (told.length) rounds.push(told);
    if (!news) break;
  }
  return { tables, rounds };
}

/** The network with what its routers know from each other, worked out anew. */
export function settle(network: Network): Network {
  if (!network.devices.some((device) => device.rip?.length || device.learned)) return network;
  const { tables } = talk(network);
  return {
    ...network,
    devices: network.devices.map((device) => {
      const { learned: _old, ...rest } = device;
      const learned = tables.get(device.id);
      return learned?.length ? { ...rest, learned } : rest;
    }),
  };
}

/** The talk of the routers, round by round, as steps to watch. */
export function traceRip(network: Network, id: string, tables: NetTables = noTables()): NetTrace {
  const { rounds } = talk(network);
  const name = (one: string) => network.devices.find((device) => device.id === one)?.label ?? one;
  const steps: NetStep[] = [];
  if (!rounds.length)
    return {
      ok: false,
      why: "No two neighbouring routers run RIP yet",
      tables,
      steps: [
        {
          at: id,
          moves: [],
          title: "Nobody to talk to",
          text: "RIP needs two routers on the same wire that both announce the network between them.",
          tone: "bad",
          tables,
        },
      ],
    };
  rounds.forEach((told, round) => {
    const last = round === rounds.length - 1;
    steps.push({
      at: told[0]?.from ?? id,
      moves: told.map((one) => ({ from: one.from, to: one.to, wave: 0 })),
      title: last
        ? "Nothing new any more"
        : `Round ${String(round + 1)}: everybody tells the neighbours`,
      text: last
        ? "The routers say the same as before, so nobody changes a table: the network has converged. RIP repeats this every 30 seconds, and so notices when a router falls silent."
        : told
            .slice(0, 4)
            .map(
              (one) =>
                `${name(one.from)} to ${name(one.to)}: ${one.routes.map((route) => `${keyOf(route)} in ${String(route.hops)}`).join(", ")}.`,
            )
            .join(" "),
      tone: last ? "good" : "ask",
      tables,
      ...(round === 0
        ? {
            ask: {
              question: "What does RIP count to choose between two ways?",
              options: [
                "The routers on the way",
                "The speed of the cables",
                "The load of the lines",
              ],
              why: "Every router adds 1. So a way over one slow line beats a way over two fast ones: that's why larger networks use OSPF, which counts costs by speed.",
            },
          }
        : {}),
    });
  });
  return { ok: true, why: "The routers agree", steps, tables };
}
