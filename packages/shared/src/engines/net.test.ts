import { describe, expect, it } from "vitest";
import { hostsIn, maskOf, ping, portProblem, reached, type Network } from "./net.js";

const two = (): Network => ({
  devices: [
    {
      id: "a",
      kind: "pc",
      label: "PC A",
      x: 0,
      y: 0,
      ports: { eth0: { ip: "10.0.1.10", prefix: 24 } },
      gateway: "10.0.1.1",
    },
    { id: "s", kind: "switch", label: "Switch", x: 0, y: 0, ports: {} },
    {
      id: "b",
      kind: "pc",
      label: "PC B",
      x: 0,
      y: 0,
      ports: { eth0: { ip: "10.0.1.20", prefix: 24 } },
      gateway: "10.0.1.1",
    },
    {
      id: "r",
      kind: "router",
      label: "R1",
      x: 0,
      y: 0,
      ports: { g0: { ip: "10.0.1.1", prefix: 24 }, g1: { ip: "10.0.9.1", prefix: 30 } },
      routes: [{ network: "10.0.2.0", prefix: 24, via: "10.0.9.2" }],
    },
    {
      id: "q",
      kind: "router",
      label: "R2",
      x: 0,
      y: 0,
      ports: { g0: { ip: "10.0.2.1", prefix: 24 }, g1: { ip: "10.0.9.2", prefix: 30 } },
      routes: [{ network: "0.0.0.0", prefix: 0, via: "10.0.9.1" }],
    },
    {
      id: "c",
      kind: "server",
      label: "Web",
      x: 0,
      y: 0,
      ports: { eth0: { ip: "10.0.2.80", prefix: 24 } },
      gateway: "10.0.2.1",
    },
  ],
  cables: [
    { a: "a", b: "s" },
    { a: "b", b: "s" },
    { a: "r", aPort: "g0", b: "s" },
    { a: "r", aPort: "g1", b: "q", bPort: "g1" },
    { a: "q", aPort: "g0", b: "c" },
  ],
});
const change = (edit: (device: (id: string) => Network["devices"][number]) => void): Network => {
  const network = two();
  edit((id) => network.devices.find((device) => device.id === id)!);
  return network;
};

describe("the network", () => {
  it("delivers on one wire and across two routers", () => {
    expect(ping(two(), "a", "b")).toMatchObject({ ok: true, path: ["a", "s", "b"] });
    expect(ping(two(), "a", "c")).toMatchObject({ ok: true, path: ["a", "s", "r", "q", "c"] });
  });

  it("fails for the reason a real one would", () => {
    expect(
      ping(
        change((d) => delete d("a").gateway),
        "a",
        "c",
      ).why,
    ).toMatch(/no default gateway/);
    expect(
      ping(
        change((d) => (d("r").routes = [])),
        "a",
        "c",
      ).why,
    ).toMatch(/R1 has no route/);
    expect(
      ping(
        change((d) => (d("q").routes = [])),
        "a",
        "c",
      ).why,
    ).toMatch(/answer didn't come back/);
    expect(
      ping(
        change((d) => (d("b").ports["eth0"] = { ip: "10.0.3.20", prefix: 24 })),
        "a",
        "b",
      ).why,
    ).toMatch(/nobody|no route/i);
    expect(
      ping(
        change((d) => (d("q").routes = [{ network: "10.0.2.0", prefix: 24, via: "10.0.9.1" }])),
        "c",
        "a",
      ).ok,
    ).toBe(false);
    expect(
      ping(
        change((d) => (d("b").ports["eth0"] = { ip: "10.0.1.10", prefix: 24 })),
        "r",
        "a",
      ).why,
    ).toMatch(/used twice/);
  });

  it("knows which addresses a device may have", () => {
    expect(portProblem({ ip: "10.0.1.0", prefix: 24 })).toMatch(/whole network/);
    expect(portProblem({ ip: "10.0.1.255", prefix: 24 })).toMatch(/broadcast/);
    expect(portProblem({ ip: "10.0.1.300", prefix: 24 })).toMatch(/isn't an IPv4/);
    expect(portProblem({ ip: "10.0.1.31", prefix: 27 })).toMatch(/broadcast/);
    expect([maskOf(26), hostsIn(26), hostsIn(30)]).toEqual(["255.255.255.192", 62, 2]);
  });

  it("checks goals", () => {
    expect(reached(two(), { kind: "ping", from: "a", to: "c", works: true, label: "" })).toBe(true);
    expect(
      reached(two(), {
        kind: "inside",
        device: "a",
        port: "eth0",
        network: "10.0.1.0",
        prefix: 24,
        label: "",
      }),
    ).toBe(true);
    expect(
      reached(two(), {
        kind: "inside",
        device: "a",
        port: "eth0",
        network: "10.0.2.0",
        prefix: 24,
        label: "",
      }),
    ).toBe(false);
  });
});
