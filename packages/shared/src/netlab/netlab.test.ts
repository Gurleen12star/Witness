import { describe, expect, it } from "vitest";
import { ping, type Network } from "../engines/net.js";
import { applyLine, NEW_SESSION, noTables, runNet, tracePing, type NetWorld } from "./index.js";

const run = (
  lines: string[],
  world: NetWorld = { network: { devices: [], cables: [] }, tables: noTables() },
) => {
  const out: string[] = [];
  for (const line of lines) {
    const reply = applyLine(world, line);
    world = reply.world;
    out.push(reply.output);
  }
  return { world, out };
};
const OFFICE = [
  "add pc pc1 10 70 PC 1",
  "add pc pc2 30 70 PC 2",
  "add switch sw1 20 40 Switch 1",
  "add router r1 45 20 R1",
  "add router r2 65 20 R2",
  "add server web 90 60 Web",
  "cable pc1 sw1",
  "cable pc2 sw1",
  "cable sw1 r1",
  "cable r1 r2",
  "cable r2 web",
  "pc1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.1",
  "pc2: ipconfig 192.168.1.11/24 192.168.1.1",
  "web: ipconfig 192.168.2.10 255.255.255.0 192.168.2.1",
  "r1: en; conf t; int g0; ip address 192.168.1.1 255.255.255.0; no shut; int g0/1; ip add 10.0.0.1 255.255.255.252; exit; ip route 192.168.2.0 255.255.255.0 10.0.0.2; end",
  "r2: enable; configure terminal; interface g0; ip address 10.0.0.2 255.255.255.252; interface g1; ip address 192.168.2.1 255.255.255.0; exit; ip route 192.168.1.0 255.255.255.0 10.0.0.1",
];

describe("the network lab", () => {
  it("pings step by step: ARP first, tables after, and fewer steps the second time", () => {
    const { world } = run(OFFICE);
    const first = tracePing(world.network, "pc1", "192.168.1.11");
    expect(first.ok).toBe(true);
    expect(first.steps.map((step) => step.title)).toEqual([
      "PC 1 wants to reach 192.168.1.11",
      "192.168.1.11 is on my own network",
      "PC 1 doesn't know the MAC address of 192.168.1.11",
      "ARP request: “Who has 192.168.1.11? Tell 192.168.1.10”",
      expect.stringContaining("ARP reply"),
      "PC 1 → Switch 1",
      "Switch 1 → PC 2",
      "PC 2 got it, and answers",
      "192.168.1.10 is on my own network",
      "PC 2 → Switch 1",
      "Switch 1 → PC 1",
      "The reply is here",
    ]);
    expect(Object.keys(first.tables.arp.pc1 ?? {})).toEqual(["192.168.1.11"]);
    expect(Object.keys(first.tables.mac.sw1 ?? {})).toHaveLength(2);
    const second = tracePing(world.network, "pc1", "192.168.1.11", first.tables);
    expect(second.steps.length).toBe(first.steps.length - 3);
  });

  it("agrees with ping, over routers and when something is wrong", () => {
    const { world } = run(OFFICE);
    const pairs: [string, string, string][] = [
      ["pc1", "web", "192.168.2.10"],
      ["pc2", "web", "192.168.2.10"],
      ["web", "pc1", "192.168.1.10"],
    ];
    const broken: Network[] = [
      world.network,
      run(["r2: en; conf t; no ip route 192.168.1.0 255.255.255.0"], world).world.network,
      run(["r1: en; conf t; no ip route 192.168.2.0 255.255.255.0"], world).world.network,
      run(["pc1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.9"], world).world.network,
      run(["pc2: ipconfig 192.168.1.1/24"], world).world.network,
      run(
        ["r2: en; conf t; ip route 192.168.2.0 255.255.255.0 10.0.0.1; int g1; no ip address"],
        world,
      ).world.network,
      run(["cut r1 r2"], world).world.network,
    ];
    for (const network of broken)
      for (const [from, to, address] of pairs) {
        const trace = tracePing(network, from, address);
        expect(trace.ok).toBe(ping(network, from, to).ok);
        expect(trace.steps.at(-1)?.tone).toBe(trace.ok ? "good" : "bad");
      }
  });

  it("keeps VLANs apart, on one switch and over two", () => {
    const { world } = run([
      ...OFFICE.slice(0, 3),
      "add switch sw2 60 40 Switch 2",
      "add pc pc3 80 70 PC 3",
      "cable pc1 sw1 10",
      "cable pc2 sw1 20",
      "cable sw1 sw2",
      "cable pc3 sw2 10",
      "pc1: ipconfig 10.0.0.1/24",
      "pc2: ipconfig 10.0.0.2/24",
      "pc3: ipconfig 10.0.0.3/24",
    ]);
    expect(ping(world.network, "pc1", "pc2").ok).toBe(false);
    expect(ping(world.network, "pc1", "pc3").ok).toBe(true);
    const moved = run(["sw1: en; conf t; int f2; switchport access vlan 10"], world);
    expect(moved.out[0]).toContain("Port f2 is in VLAN 10");
    expect(ping(moved.world.network, "pc1", "pc2").ok).toBe(true);
    expect(applyLine(moved.world, "sw1: en; show vlan brief").output).toMatch(/10\s+f1, f2/);
  });

  it("lends addresses, looks up names and opens a page", () => {
    let { world } = run([
      "add pc pc1 10 70 PC 1",
      "add switch sw1 20 40 Switch 1",
      "add server srv 60 40 Server",
      "cable pc1 sw1",
      "cable srv sw1",
      "srv: ipconfig 10.0.0.2/24",
    ]);
    world = {
      ...world,
      network: {
        ...world.network,
        devices: world.network.devices.map((device) =>
          device.id === "srv"
            ? {
                ...device,
                pool: { from: "10.0.0.2", prefix: 24, dns: "10.0.0.2" },
                names: { "www.college.in": "10.0.0.2" },
                page: "Welcome",
              }
            : device,
        ),
      },
    };
    const lease = applyLine(world, "pc1: ipconfig /renew");
    expect(lease.output).toBe("PC 1 got 10.0.0.3/24.");
    expect(lease.trace?.steps.map((step) => step.title.split(":")[0])).toEqual([
      "DISCOVER",
      "OFFER",
      "REQUEST",
      "ACK",
    ]);
    expect(applyLine(lease.world, "pc1: nslookup www.college.in").output).toContain("10.0.0.2");
    const visit = applyLine(lease.world, "pc1: curl http://www.college.in/");
    expect(visit.output).toContain("Welcome");
    expect(visit.trace?.steps.map((step) => step.frame?.says).filter(Boolean)).toContain(
      "TCP: SYN + ACK",
    );
    expect(applyLine(lease.world, "pc1: curl www.nobody.in").output).toMatch(/isn't known/);
  });

  it("answers at the right level, and says what's wrong in words", () => {
    const { world } = run(OFFICE);
    expect(runNet(world, "r1", NEW_SESSION, "ip route 1.0.0.0 255.0.0.0 2.2.2.2").output).toMatch(
      /enable first/,
    );
    expect(applyLine(world, "r1: en; show ip route").output).toMatch(
      /S\s+192\.168\.2\.0\/24\s+via 10\.0\.0\.2/,
    );
    expect(
      applyLine(world, "r1: en; conf t; int g1; ip address 192.168.1.5 255.255.255.0").output,
    ).toMatch(/overlaps/);
    expect(applyLine(world, "pc1: tracert 192.168.2.10").output).toMatch(
      /1 .*192\.168\.1\.1[\s\S]*2 .*10\.0\.0\.2[\s\S]*3 .*192\.168\.2\.10/,
    );
    expect(applyLine(world, "pc1: ipconfig 192.168.1.255 255.255.255.0").output).toMatch(
      /broadcast/,
    );
    expect(applyLine(world, "cable pc1 pc2").output).toMatch(/one network card/);
  });

  it("lets routers learn from each other, and find another way when a cable is cut", () => {
    const { world } = run([
      "add pc pc1 5 80 PC 1",
      "add router r1 20 40 R1",
      "add router r2 80 40 R2",
      "add router r3 50 10 R3",
      "add pc pc2 95 80 PC 2",
      "cable pc1 r1",
      "cable r1 r2",
      "cable r2 pc2",
      "cable r1 r3",
      "cable r3 r2",
      "pc1: ipconfig 192.168.1.10/24 192.168.1.1",
      "pc2: ipconfig 192.168.2.10/24 192.168.2.1",
      "r1: en; conf t; int g0; ip address 192.168.1.1 255.255.255.0; int g1; ip address 10.0.12.1 255.255.255.252; int g2; ip address 10.0.13.1 255.255.255.252; exit; router rip; network 192.168.1.0; network 10.0.0.0",
      "r2: en; conf t; int g0; ip address 10.0.12.2 255.255.255.252; int g1; ip address 192.168.2.1 255.255.255.0; int g2; ip address 10.0.23.2 255.255.255.252; exit; router rip; network 192.168.2.0; network 10.0.0.0",
      "r3: en; conf t; int g0; ip address 10.0.13.2 255.255.255.252; int g1; ip address 10.0.23.1 255.255.255.252; exit; router rip; network 10.0.0.0",
    ]);
    expect(applyLine(world, "r1: en; show ip route").output).toMatch(
      /R\s+192\.168\.2\.0\/24\s+via 10\.0\.12\.2, 1 hop/,
    );
    expect(tracePing(world.network, "pc1", "192.168.2.10").hops).toEqual(["r1", "r2", "pc2"]);
    const cut = run(["cut r1 r2"], world).world;
    expect(tracePing(cut.network, "pc1", "192.168.2.10").hops).toEqual(["r1", "r3", "r2", "pc2"]);
    const debug = applyLine(cut, "r1: en; debug ip rip").trace;
    expect(debug?.steps.at(-1)?.title).toBe("Nothing new any more");
  });
});
