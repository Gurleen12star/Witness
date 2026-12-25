import type { NetDevice, NetPort } from "@witness/shared";

/** What the drawings of a network share: names, pictures and measures. */
export type Kind = NetDevice["kind"];
export const NAMES: Record<Kind, string> = {
  pc: "Computer",
  server: "Server",
  switch: "Switch",
  router: "Router",
};
export const ICONS: Record<Kind, string> = {
  pc: "M-11 -9h22v14h-22zM-5 10h10M0 5v5",
  server: "M-9 -11h18v7h-18zM-9 -1h18v7h-18zM-5 -7.5h.1M-5 2.5h.1",
  switch:
    "M-13 -6h26v12h-26zM-8 -1.500l3.500 -2.500M-8 -1.500l3.500 2.500M-8 -1.500h7M8 1.500l-3.500 -2.500M8 1.500l-3.500 2.500M8 1.500h-7",
  router: "M0 -11a11 11 0 1 0 0 22a11 11 0 1 0 0-22M-6 0h12M3 -3l3 3l-3 3M0 -6v12M-3 3l3 3l3 -3",
};
/** The drawing's own space; every place in the lesson is given in percent of it. */
export const [W, H] = [800, 480];
/** Left and right of it, for addresses under the devices at the edge. */
export const SIDE = 28;
export const at = (device: NetDevice) => ({ x: (device.x / 100) * W, y: (device.y / 100) * H });
export const written = (port: NetPort) => (port ? `${port.ip}/${port.prefix}` : "no address");
export const portsOf = (device: NetDevice) => Object.entries(device.ports);

export const field =
  "h-9 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-2.5 font-mono text-[0.8125rem] outline-none focus:border-ink disabled:opacity-60";
export const button =
  "inline-flex h-9 items-center justify-center rounded-lg border border-line-strong px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink disabled:opacity-50";
