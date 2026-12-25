import { ping, portProblem, sameNetwork } from "@witness/shared";
import { deviceIn, switchPorts, type NetWorld } from "@witness/shared/netlab";

/** The network, what it learned, and every line that was run: “pc1 ping 192.168.1.11 ok”. */
export type LabWorld = NetWorld & { log: string[] };
export type NetLabStep = {
  /** What to do. */
  text: string;
  /** The idea behind it, for when it's done. */
  why: string;
  /** The same, as lines for “Do it for me”. */
  how: string[];
  done: (world: LabWorld) => boolean;
};
export type NetLabGuide = {
  id: string;
  title: string;
  aim: string;
  /** The theory a student needs before touching anything. */
  theory: string[];
  /** Lines that build the network the lab begins with. */
  start: string[];
  steps: NetLabStep[];
  /** What an examiner asks afterwards. */
  viva: { question: string; answer: string }[];
};

/* What a step can check. */
const address = (world: LabWorld, id: string, port = "eth0") =>
  deviceIn(world.network, id)?.ports[port] ?? null;
const has =
  (id: string, ip: string, prefix = 24, port = "eth0") =>
  (world: LabWorld) => {
    const one = address(world, id, port);
    return one?.ip === ip && one.prefix === prefix;
  };
const inside = (world: LabWorld, id: string, network: string, prefix: number) => {
  const one = address(world, id);
  return Boolean(
    one && !portProblem(one) && one.prefix === prefix && sameNetwork(one.ip, network, prefix),
  );
};
const gateway = (id: string, ip: string) => (world: LabWorld) =>
  deviceIn(world.network, id)?.gateway === ip;
const ran =
  (device: string, line: string, how: "ok" | "no" | "" = "") =>
  (world: LabWorld) =>
    world.log.some((entry) => entry.startsWith(`${device} ${line}`) && entry.endsWith(how));
const joined = (a: string, b: string) => (world: LabWorld) =>
  world.network.cables.some((one) => (one.a === a && one.b === b) || (one.a === b && one.b === a));
const reaches = (a: string, b: string) => (world: LabWorld) => ping(world.network, a, b).ok;
const route = (id: string, network: string, prefix: number, via: string) => (world: LabWorld) =>
  Boolean(
    deviceIn(world.network, id)?.routes?.some(
      (one) => one.network === network && one.prefix === prefix && one.via === via,
    ),
  );
const vlan = (id: string, other: string, wanted: number) => (world: LabWorld) =>
  switchPorts(world.network, id).some((port) => port.other === other && port.vlan === wanted);
const all =
  (...checks: ((world: LabWorld) => boolean)[]) =>
  (world: LabWorld) =>
    checks.every((check) => check(world));

const LAN = [
  "add pc pc1 14 74 PC 1",
  "add pc pc2 40 74 PC 2",
  "add pc pc3 66 74 PC 3",
  "add switch sw1 40 34 Switch 1",
  "cable pc1 sw1",
  "cable pc2 sw1",
  "cable pc3 sw1",
];
const LAN_IPS = [
  "pc1: ipconfig 192.168.1.11 255.255.255.0",
  "pc2: ipconfig 192.168.1.12 255.255.255.0",
  "pc3: ipconfig 192.168.1.13 255.255.255.0",
];
/** Two offices, a router each, and a cable between the routers. */
const TWO_OFFICES = [
  "add pc pc1 10 76 PC 1",
  "add switch sw1 22 46 Switch 1",
  "add router r1 36 20 R1",
  "add router r2 64 20 R2",
  "add switch sw2 78 46 Switch 2",
  "add pc pc2 90 76 PC 2",
  "cable pc1 sw1",
  "cable sw1 r1",
  "cable r1 r2",
  "cable r2 sw2",
  "cable sw2 pc2",
];
const TWO_OFFICES_IPS = [
  "pc1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.1",
  "pc2: ipconfig 192.168.2.10 255.255.255.0 192.168.2.1",
  "r1: enable; configure terminal; interface g0; ip address 192.168.1.1 255.255.255.0; interface g1; ip address 10.0.0.1 255.255.255.252",
  "r2: enable; configure terminal; interface g0; ip address 10.0.0.2 255.255.255.252; interface g1; ip address 192.168.2.1 255.255.255.0",
];

export const NET_LABS: NetLabGuide[] = [
  {
    id: "first-ping",
    title: "Two Computers and a Cable",
    aim: "Build the smallest network there is, give both sides an address and send a ping.",
    theory: [
      "Two computers can talk when three things are right: a cable joins them, each has an **IP address** of its own, and both addresses belong to the **same network**.",
      "The **subnet mask** says which part of an address names the network. With `255.255.255.0`, also written `/24`, the first three numbers do. So `192.168.1.10` and `192.168.1.20` are neighbours, and `192.168.2.20` isn't.",
      "A **ping** is the first test of every network engineer: a small message that asks “are you there?”, and an answer.",
    ],
    start: ["add pc pc1 22 50 PC 1", "add pc pc2 78 50 PC 2"],
    steps: [
      {
        text: "Join **PC 1** and **PC 2** with a cable. Press Cable, choose the first computer, then the second.",
        why: "The cable is layer 1, the physical layer. Without it nothing else matters, so it's also the first thing to check when something fails.",
        how: ["cable pc1 pc2"],
        done: joined("pc1", "pc2"),
      },
      {
        text: "Give **PC 1** the address `192.168.1.10` with the mask `255.255.255.0`. Choose PC 1, then use its settings, or its command line: `ipconfig 192.168.1.10 255.255.255.0`",
        why: "The mask is part of the address. Without it a computer can't tell who's a neighbour.",
        how: ["pc1: ipconfig 192.168.1.10 255.255.255.0"],
        done: has("pc1", "192.168.1.10"),
      },
      {
        text: "Send a ping from **PC 1** to `192.168.1.20` although PC 2 has no address yet. Watch where it stops.",
        why: "Nobody owned that address, so nobody answered the ARP question. A failed ping tells you something: read where it stopped.",
        how: ["pc1: ping 192.168.1.20"],
        done: ran("pc1", "ping 192.168.1.20"),
      },
      {
        text: "Give **PC 2** the address `192.168.1.20`, same mask.",
        why: "Same first three numbers, another last one: the same network, and no address twice.",
        how: ["pc2: ipconfig 192.168.1.20 255.255.255.0"],
        done: has("pc2", "192.168.1.20"),
      },
      {
        text: "Ping again from **PC 1** to `192.168.1.20`, and go through it step by step.",
        why: "Request and reply are two messages, each with its own way. Only when both arrive is the ping a success.",
        how: ["pc1: ping 192.168.1.20"],
        done: ran("pc1", "ping 192.168.1.20", "ok"),
      },
    ],
    viva: [
      {
        question: "Which protocol does ping use?",
        answer:
          "ICMP: an echo request, and an echo reply. It has no ports, because it works directly on IP.",
      },
      {
        question: "Why can't you use 192.168.1.0 or 192.168.1.255 for a computer in a /24?",
        answer:
          "The first names the network itself, the last is the broadcast address that reaches everybody in it.",
      },
      {
        question: "What does /24 mean?",
        answer:
          "24 of the 32 bits name the network. 8 bits are left for devices: 256 addresses, 254 of them usable.",
      },
    ],
  },
  {
    id: "switch",
    title: "A Switch Learns",
    aim: "Connect three computers to a switch and watch it fill its table.",
    theory: [
      "A **switch** joins many devices into one local network, a LAN. It works on layer 2: it reads **MAC addresses**, the numbers built into network cards, and never looks at IP addresses.",
      "Nobody tells a switch who sits where. It **learns**: whenever a frame comes in, it notes the sender's MAC address and the port. When it knows the receiver, the frame leaves by one port. When it doesn't, the frame goes out of all the others: that's called **flooding**.",
    ],
    start: LAN.slice(0, 4),
    steps: [
      {
        text: "Plug all three computers into **Switch 1**.",
        why: "Each device gets a cable of its own to the switch. This shape is called a star: one broken cable cuts off one computer, not all.",
        how: ["cable pc1 sw1", "cable pc2 sw1", "cable pc3 sw1"],
        done: all(joined("pc1", "sw1"), joined("pc2", "sw1"), joined("pc3", "sw1")),
      },
      {
        text: "Give them the addresses `192.168.1.11`, `192.168.1.12` and `192.168.1.13`, all with the mask `255.255.255.0`.",
        why: "The switch itself needs no address to do its work.",
        how: LAN_IPS,
        done: all(
          has("pc1", "192.168.1.11"),
          has("pc2", "192.168.1.12"),
          has("pc3", "192.168.1.13"),
        ),
      },
      {
        text: "Look at the switch before anybody has sent something: on **Switch 1** type `enable`, then `show mac address-table`.",
        why: "Empty. A switch knows nothing until somebody speaks.",
        how: ["sw1: enable; show mac address-table"],
        done: ran("sw1", "show mac"),
      },
      {
        text: "Ping from **PC 1** to `192.168.1.12`, and watch what the switch does with the first question.",
        why: "The ARP request went to everyone, PC 3 too. The reply went to PC 1 only, because the switch had already learned where PC 1 is.",
        how: ["pc1: ping 192.168.1.12"],
        done: ran("pc1", "ping 192.168.1.12", "ok"),
      },
      {
        text: "Look at the table again: `show mac address-table`.",
        why: "Two entries: the two that have sent something. PC 3 only listened, so the switch doesn't know it yet.",
        how: ["sw1: enable; show mac address-table"],
        done: (world) =>
          Object.keys(world.tables.mac.sw1 ?? {}).length >= 2 &&
          world.log.filter((entry) => entry.startsWith("sw1 show mac")).length >= 2,
      },
      {
        text: "Ping from **PC 3** to `192.168.1.11`. Then look at the table a last time: how many entries are there?",
        why: "Three. Now every frame between these computers takes one way only, and others can't listen in.",
        how: ["pc3: ping 192.168.1.11", "sw1: enable; show mac address-table"],
        done: (world) => Object.keys(world.tables.mac.sw1 ?? {}).length >= 3,
      },
    ],
    viva: [
      {
        question: "Hub or switch: what's the difference?",
        answer:
          "A hub repeats every signal on all ports. A switch reads the MAC address and sends the frame to one port, so several pairs can talk at once.",
      },
      {
        question: "What does a switch do with a frame for a MAC address it doesn't know?",
        answer:
          "It floods it: out of every port except the one it came from. The answer teaches it the port.",
      },
      {
        question: "How long do entries stay?",
        answer:
          "They age: on many switches an entry is forgotten after about five minutes without a frame, so a moved computer is found again.",
      },
    ],
  },
  {
    id: "arp",
    title: "ARP: From IP to MAC Address",
    aim: "See why the first ping takes longer, and what an ARP table is for.",
    theory: [
      "A program knows IP addresses, a cable carries frames with MAC addresses. **ARP**, the Address Resolution Protocol, joins the two: “Who has 192.168.1.12?”, asked to everybody, answered by one.",
      "The answer is kept in the **ARP table** for some minutes. That's why the first packet to a new neighbour often takes longer than the second.",
      "ARP stays on its own wire. For an address in another network the computer asks for the MAC address of its **gateway** instead.",
    ],
    start: [...LAN, ...LAN_IPS],
    steps: [
      {
        text: "On **PC 1** type `arp -a`. What does it know?",
        why: "Nothing yet: it has never talked to anybody.",
        how: ["pc1: arp -a"],
        done: ran("pc1", "arp"),
      },
      {
        text: "Ping `192.168.1.13` from **PC 1** and count the steps.",
        why: "Before the first echo request there were an ARP request and an ARP reply.",
        how: ["pc1: ping 192.168.1.13"],
        done: ran("pc1", "ping 192.168.1.13", "ok"),
      },
      {
        text: "Type `arp -a` again on **PC 1**.",
        why: "Now the pair is there, and it's marked “dynamic”: learned, not typed in by a person.",
        how: ["pc1: arp -a"],
        done: (world) =>
          Boolean(world.tables.arp.pc1?.["192.168.1.13"]) &&
          world.log.filter((entry) => entry.startsWith("pc1 arp")).length >= 2,
      },
      {
        text: "Send the same ping once more. Which steps are missing now?",
        why: "The question to everybody. In a large network that matters: every broadcast interrupts every device.",
        how: ["pc1: ping 192.168.1.13"],
        done: (world) =>
          world.log.filter((entry) => entry.startsWith("pc1 ping 192.168.1.13")).length >= 2,
      },
      {
        text: "Look at **PC 3** with `arp -a`. It never asked for anything. Why is there an entry?",
        why: "The request already carried PC 1's own pair, so PC 3 could note it and answer without asking back.",
        how: ["pc3: arp -a"],
        done: ran("pc3", "arp"),
      },
    ],
    viva: [
      {
        question: "On which layer does ARP work?",
        answer:
          "Between layer 2 and layer 3: it's carried in Ethernet frames, not in IP packets, and it finds the MAC address for an IP address.",
      },
      {
        question: "Why is ARP open to attack?",
        answer:
          "Anybody may answer. A machine that claims the gateway's address gets the others' traffic: ARP spoofing. Switches can check the answers, and encryption protects the content.",
      },
      {
        question: "Which MAC address is used for a server on the internet?",
        answer: "The gateway's. MAC addresses never cross a router.",
      },
    ],
  },
  {
    id: "masks",
    title: "Subnetting: One Block, Two Departments",
    aim: "Cut a /24 in halves, and see that the mask alone decides who's a neighbour.",
    theory: [
      "A block such as `192.168.10.0/24` can be cut into smaller networks by lending bits from the device part. One bit more makes two halves: `192.168.10.0/25` with .1 to .126, and `192.168.10.128/25` with .129 to .254.",
      "To find the network of an address: the block size is 256 minus the last number of the mask. For `/25` the mask ends in 128, so blocks begin at 0 and 128. For `/26` it's 192: blocks begin at 0, 64, 128 and 192.",
      "In every subnet the first address names the network and the last one is for broadcast. So a `/26` has 64 addresses and room for **62** devices.",
    ],
    start: [
      "add pc pc1 10 74 Sales 1",
      "add pc pc2 34 74 Sales 2",
      "add pc pc3 60 74 Accounts 1",
      "add pc pc4 86 74 Accounts 2",
      "add switch sw1 48 30 Switch 1",
      "cable pc1 sw1",
      "cable pc2 sw1",
      "cable pc3 sw1",
      "cable pc4 sw1",
    ],
    steps: [
      {
        text: "Sales gets the **first half** of `192.168.10.0/24`. Give Sales 1 and Sales 2 any two addresses in it, mask `255.255.255.128`.",
        why: "Anything from .1 to .126 is right. 255.255.255.128 is /25: 25 bits for the network, 7 for devices.",
        how: ["pc1: ipconfig 192.168.10.1/25", "pc2: ipconfig 192.168.10.2/25"],
        done: (world) =>
          inside(world, "pc1", "192.168.10.0", 25) &&
          inside(world, "pc2", "192.168.10.0", 25) &&
          reaches("pc1", "pc2")(world),
      },
      {
        text: "Accounts gets the **second half**. Work out its first usable address, then set both computers.",
        why: "The half begins at .128, which names the network, so .129 is the first usable address and .254 the last.",
        how: ["pc3: ipconfig 192.168.10.129/25", "pc4: ipconfig 192.168.10.130/25"],
        done: (world) =>
          inside(world, "pc3", "192.168.10.128", 25) &&
          inside(world, "pc4", "192.168.10.128", 25) &&
          reaches("pc3", "pc4")(world),
      },
      {
        text: "Ping from **Sales 1** to the address of **Accounts 1**. They hang on the same switch: does it work?",
        why: "No. Sales 1 compares 25 bits, finds another network, and has no gateway to give the packet to. The mask separates them, though the cable doesn't.",
        how: ["pc1: ping 192.168.10.129"],
        done: (world) =>
          world.log.some((entry) =>
            /^pc1 ping 192\.168\.10\.(12[89]|1[3-9]\d|2\d\d) no$/.test(entry),
          ),
      },
      {
        text: "Now cut finer: Sales needs only 60 devices. Change Sales 1 and Sales 2 to the block `192.168.10.64/26`.",
        why: "/26 is 255.255.255.192, blocks of 64. This one runs from .64 to .127, usable .65 to .126: 62 devices.",
        how: ["pc1: ipconfig 192.168.10.65/26", "pc2: ipconfig 192.168.10.66/26"],
        done: (world) =>
          inside(world, "pc1", "192.168.10.64", 26) &&
          inside(world, "pc2", "192.168.10.64", 26) &&
          reaches("pc1", "pc2")(world),
      },
    ],
    viva: [
      { question: "How many usable addresses has a /27?", answer: "32 minus 2: 30." },
      {
        question: "In which /26 does 10.1.1.200 lie?",
        answer:
          "Blocks begin at 0, 64, 128 and 192, so it's 10.1.1.192/26, with the broadcast address 10.1.1.255.",
      },
      {
        question: "Why subnet at all?",
        answer:
          "Smaller broadcast areas, a border between departments that a router can guard, and no waste of addresses.",
      },
    ],
  },
  {
    id: "router",
    title: "A Router Between Two Networks",
    aim: "Let two networks talk through a router, and see what changes on the packet.",
    theory: [
      "Devices in different networks never talk directly. A **router** has a port in each of them and carries packets across.",
      "Every computer needs a **default gateway**: the address of the router's port in its own network. Whatever isn't local goes there.",
      "On the way the **IP addresses stay the same**, but the frame is new on every wire: new MAC addresses, and the TTL is one less.",
    ],
    start: [
      "add pc pc1 12 74 PC 1",
      "add switch sw1 26 44 Switch 1",
      "add router r1 50 20 R1",
      "add switch sw2 74 44 Switch 2",
      "add pc pc2 88 74 PC 2",
      "cable pc1 sw1",
      "cable pc2 sw2",
      "pc1: ipconfig 192.168.1.10 255.255.255.0",
      "pc2: ipconfig 192.168.2.10 255.255.255.0",
    ],
    steps: [
      {
        text: "Join both switches to **R1**: first Switch 1, then Switch 2. The router opens a port for each: `g0` and `g1`.",
        why: "One port in every network: that's what makes it a router and not a switch.",
        how: ["cable sw1 r1", "cable sw2 r1"],
        done: all(joined("sw1", "r1"), joined("sw2", "r1")),
      },
      {
        text: "Give `g0` the address `192.168.1.1` and `g1` the address `192.168.2.1`, both with mask `255.255.255.0`. On the command line: `enable`, `configure terminal`, `interface g0`, `ip address 192.168.1.1 255.255.255.0`, then the same for `g1`.",
        why: "By custom the router takes the first or the last address of a network, so that people can guess it.",
        how: [
          "r1: enable; configure terminal; interface g0; ip address 192.168.1.1 255.255.255.0; no shutdown; interface g1; ip address 192.168.2.1 255.255.255.0; no shutdown; end",
        ],
        done: all(has("r1", "192.168.1.1", 24, "g0"), has("r1", "192.168.2.1", 24, "g1")),
      },
      {
        text: "Look at the routing table: `show ip route` on **R1**.",
        why: "Two lines marked C, connected. A router knows its own networks without being told.",
        how: ["r1: enable; show ip route"],
        done: ran("r1", "show ip route"),
      },
      {
        text: "Ping `192.168.2.10` from **PC 1**. It stops at once. Read why.",
        why: "PC 1 knows the target is elsewhere, but nobody told it where the way out is.",
        how: ["pc1: ping 192.168.2.10"],
        done: ran("pc1", "ping 192.168.2.10", "no"),
      },
      {
        text: "Set the gateways: PC 1 gets `192.168.1.1`, PC 2 gets `192.168.2.1`.",
        why: "Each computer needs the router's address in its own network. A gateway elsewhere couldn't be reached.",
        how: [
          "pc1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.1",
          "pc2: ipconfig 192.168.2.10 255.255.255.0 192.168.2.1",
        ],
        done: all(gateway("pc1", "192.168.1.1"), gateway("pc2", "192.168.2.1")),
      },
      {
        text: "Ping again, and compare the frame before and after the router: what's the same, what's new?",
        why: "Same IP addresses, new MAC addresses, TTL 63 instead of 64.",
        how: ["pc1: ping 192.168.2.10"],
        done: ran("pc1", "ping 192.168.2.10", "ok"),
      },
    ],
    viva: [
      {
        question: "What happens to a packet when no route matches?",
        answer:
          "The router drops it and usually sends the sender an ICMP message: destination unreachable.",
      },
      {
        question: "Does PC 1 learn the MAC address of PC 2?",
        answer: "No. It learns the router's. PC 2's card is known only on its own wire.",
      },
      {
        question: "What's the TTL for?",
        answer:
          "Each router takes 1 off. At 0 the packet is dropped, so a wrong route can't make it circle for ever.",
      },
    ],
  },
  {
    id: "static",
    title: "Static Routes Between Two Offices",
    aim: "Join two offices over two routers, and learn that every way needs a way back.",
    theory: [
      "A router knows the networks at its own ports. Every other network has to be told, by a person as a **static route**, or by a routing protocol such as OSPF.",
      "A route reads: to reach *this network*, give the packet to *that neighbour*. The neighbour, called the **next hop**, must be on a wire of the router itself.",
      "The line between the routers is a network too. It needs only two addresses, so it gets a `/30`: `10.0.0.0/30` with .1 and .2.",
    ],
    start: [...TWO_OFFICES, ...TWO_OFFICES_IPS],
    steps: [
      {
        text: "All addresses are set. Ping `192.168.2.10` from **PC 1**. Where does it stop?",
        why: "At R1. It knows 192.168.1.0 and 10.0.0.0, and has never heard of 192.168.2.0.",
        how: ["pc1: ping 192.168.2.10"],
        done: ran("pc1", "ping 192.168.2.10", "no"),
      },
      {
        text: "Tell **R1** the way: `ip route 192.168.2.0 255.255.255.0 10.0.0.2`",
        why: "Network, mask, next hop. 10.0.0.2 is R2's end of the line between them.",
        how: ["r1: enable; configure terminal; ip route 192.168.2.0 255.255.255.0 10.0.0.2; end"],
        done: route("r1", "192.168.2.0", 24, "10.0.0.2"),
      },
      {
        text: "Ping again. It gets further. What's missing now?",
        why: "The request arrives, but R2 has no route to 192.168.1.0, so the reply is lost. This is the most common mistake with static routes.",
        how: ["pc1: ping 192.168.2.10"],
        done: (world) =>
          route("r1", "192.168.2.0", 24, "10.0.0.2")(world) &&
          world.log.filter((entry) => entry === "pc1 ping 192.168.2.10 no").length >= 2,
      },
      {
        text: "Give **R2** the way back to `192.168.1.0`.",
        why: "The next hop is now R1's end: 10.0.0.1.",
        how: ["r2: enable; configure terminal; ip route 192.168.1.0 255.255.255.0 10.0.0.1; end"],
        done: route("r2", "192.168.1.0", 24, "10.0.0.1"),
      },
      {
        text: "Ping once more. Then type `tracert 192.168.2.10` on **PC 1** and read the list of routers.",
        why: "Traceroute sends packets with TTL 1, 2, 3 … Each router that throws one away tells its name by doing so.",
        how: ["pc1: ping 192.168.2.10", "pc1: tracert 192.168.2.10"],
        done: all(ran("pc1", "ping 192.168.2.10", "ok"), ran("pc1", "tracert 192.168.2.10", "ok")),
      },
    ],
    viva: [
      {
        question: "Static or dynamic routing: when which?",
        answer:
          "Static for a few networks that hardly change. Dynamic when there are many, or when another way must be found by itself after a failure.",
      },
      {
        question: "Two routes match: 10.0.0.0/8 and 10.1.0.0/16. Which is used for 10.1.2.3?",
        answer: "The /16: the longest matching prefix wins.",
      },
      {
        question: "What do OSPF and RIP count?",
        answer:
          "RIP counts routers on the way, up to 15. OSPF adds up costs that depend on the speed of the links, and finds the shortest way with Dijkstra's algorithm.",
      },
    ],
  },
  {
    id: "default-route",
    title: "Default Route, and a Loop",
    aim: "Use one route for everything else, and see what the TTL protects from.",
    theory: [
      "Nobody writes a route for every network in the world. `0.0.0.0/0` matches every address: it's the **default route**, used when nothing better fits.",
      "It's comfortable and dangerous: when two routers point their default routes at each other, a packet for an unknown network goes round and round. The **TTL** ends that.",
    ],
    start: [...TWO_OFFICES, ...TWO_OFFICES_IPS],
    steps: [
      {
        text: "Give **R1** a default route to R2: `ip route 0.0.0.0 0.0.0.0 10.0.0.2`",
        why: "Mask 0.0.0.0 means: compare no bits. So everything matches.",
        how: ["r1: enable; configure terminal; ip route 0.0.0.0 0.0.0.0 10.0.0.2; end"],
        done: route("r1", "0.0.0.0", 0, "10.0.0.2"),
      },
      {
        text: "Give **R2** a default route to R1, and ping `192.168.2.10` from **PC 1**.",
        why: "It works: each router knows one side itself and sends the rest to the other.",
        how: [
          "r2: enable; configure terminal; ip route 0.0.0.0 0.0.0.0 10.0.0.1; end",
          "pc1: ping 192.168.2.10",
        ],
        done: all(route("r2", "0.0.0.0", 0, "10.0.0.1"), ran("pc1", "ping 192.168.2.10", "ok")),
      },
      {
        text: "Now ping an address that nobody has: `8.8.8.8`. Watch the routers.",
        why: "R1 says “to R2”, R2 says “to R1”. Without a TTL this packet would still be travelling next year.",
        how: ["pc1: ping 8.8.8.8"],
        done: ran("pc1", "ping 8.8.8.8", "no"),
      },
      {
        text: "Repair it: take the default route away from **R2** and give it an exact route to `192.168.1.0/24` instead.",
        why: "Only one side may say “everything else that way”: the side that leads to the internet.",
        how: [
          "r2: enable; configure terminal; no ip route 0.0.0.0 0.0.0.0; ip route 192.168.1.0 255.255.255.0 10.0.0.1; end",
        ],
        done: (world) =>
          route("r2", "192.168.1.0", 24, "10.0.0.1")(world) &&
          !route("r2", "0.0.0.0", 0, "10.0.0.1")(world),
      },
      {
        text: "Ping `8.8.8.8` again. It still fails, but in a better way. How?",
        why: "R2 says at once that it has no route. A quick, clear no is better than a loop.",
        how: ["pc1: ping 8.8.8.8"],
        done: (world) =>
          !route("r2", "0.0.0.0", 0, "10.0.0.1")(world) &&
          world.log.filter((entry) => entry.startsWith("pc1 ping 8.8.8.8")).length >= 2,
      },
    ],
    viva: [
      {
        question: "What's another name for the default route?",
        answer: "Gateway of last resort. In a routing table it's marked S* on many routers.",
      },
      {
        question: "What does your router at home have?",
        answer: "Your home network as a connected route, and a default route to the provider.",
      },
      {
        question: "Who sends the message “time exceeded”?",
        answer:
          "The router where the TTL reached 0, by ICMP. Traceroute lives from these messages.",
      },
    ],
  },
  {
    id: "rip",
    title: "RIP: Routers That Tell Each Other",
    aim: "Switch on a routing protocol, and watch the network repair itself when a cable is cut.",
    theory: [
      "Static routes are fine for two offices. With twenty nobody wants to type them, and when a line breaks they stay wrong until a person comes. A **routing protocol** does the work: routers tell each other which networks they reach.",
      "**RIP** is the oldest and simplest. Every router tells its neighbours its table every 30 seconds. They add **1 hop** and keep the shortest way. That's the **distance vector** idea, and the Bellman-Ford algorithm behind it.",
      "15 hops is the most, 16 means unreachable. Larger networks use **OSPF**: every router knows the whole map and works out the cheapest ways with Dijkstra's algorithm.",
    ],
    start: [
      "add pc pc1 6 82 PC 1",
      "add router r1 24 54 R1",
      "add router r3 50 20 R3",
      "add router r2 76 54 R2",
      "add pc pc2 94 82 PC 2",
      "cable pc1 r1",
      "cable r1 r2",
      "cable r2 pc2",
      "cable r1 r3",
      "cable r3 r2",
      "pc1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.1",
      "pc2: ipconfig 192.168.2.10 255.255.255.0 192.168.2.1",
      "r1: enable; configure terminal; interface g0; ip address 192.168.1.1 255.255.255.0; interface g1; ip address 10.0.12.1 255.255.255.252; interface g2; ip address 10.0.13.1 255.255.255.252",
      "r2: enable; configure terminal; interface g0; ip address 10.0.12.2 255.255.255.252; interface g1; ip address 192.168.2.1 255.255.255.0; interface g2; ip address 10.0.23.2 255.255.255.252",
      "r3: enable; configure terminal; interface g0; ip address 10.0.13.2 255.255.255.252; interface g1; ip address 10.0.23.1 255.255.255.252",
    ],
    steps: [
      {
        text: "Switch RIP on at **R1**: `enable`, `configure terminal`, `router rip`, then `network 192.168.1.0` and `network 10.0.0.0`.",
        why: "network means two things: talk RIP on the ports inside it, and tell others about it. 10.0.0.0 covers all ports that begin with 10.",
        how: [
          "r1: enable; configure terminal; router rip; network 192.168.1.0; network 10.0.0.0; end",
        ],
        done: (world) => (deviceIn(world.network, "r1")?.rip?.length ?? 0) >= 2,
      },
      {
        text: "Do the same on **R2** with `192.168.2.0` and `10.0.0.0`, and on **R3** with `10.0.0.0`.",
        why: "Each router announces only what lies at its own ports. The rest they learn from each other.",
        how: [
          "r2: enable; configure terminal; router rip; network 192.168.2.0; network 10.0.0.0; end",
          "r3: enable; configure terminal; router rip; network 10.0.0.0; end",
        ],
        done: (world) =>
          Boolean(
            deviceIn(world.network, "r1")?.learned?.some((one) => one.network === "192.168.2.0"),
          ) && (deviceIn(world.network, "r3")?.learned?.length ?? 0) >= 2,
      },
      {
        text: "Watch them talk: `debug ip rip` on **R1**. Then look at `show ip route`.",
        why: "Lines marked R were learned. 192.168.2.0 is 1 hop away over R2, and would be 2 over R3, so the short way is kept.",
        how: ["r1: enable; debug ip rip", "r1: enable; show ip route"],
        done: all(ran("r1", "debug ip rip"), ran("r1", "show ip route")),
      },
      {
        text: "Ping `192.168.2.10` from **PC 1**, then find the way with `tracert`.",
        why: "Nobody typed a route, and the ping works both ways.",
        how: ["pc1: ping 192.168.2.10", "pc1: tracert 192.168.2.10"],
        done: all(ran("pc1", "ping 192.168.2.10", "ok"), ran("pc1", "tracert 192.168.2.10", "ok")),
      },
      {
        text: "Now **unplug** the cable between R1 and R2: choose R1, open its settings, and press Unplug.",
        why: "In real life RIP needs a while to notice: up to three minutes. OSPF does it in seconds.",
        how: ["cut r1 r2"],
        done: (world) =>
          !joined("r1", "r2")(world) &&
          Boolean(
            deviceIn(world.network, "r1")?.learned?.some(
              (one) => one.network === "192.168.2.0" && one.hops === 2,
            ),
          ),
      },
      {
        text: "Trace the way once more from **PC 1**.",
        why: "It goes over R3 now: one hop more, and nobody had to come in at night.",
        how: ["pc1: tracert 192.168.2.10"],
        done: (world) =>
          !joined("r1", "r2")(world) &&
          world.log.filter((entry) => entry === "pc1 tracert 192.168.2.10 ok").length >= 2,
      },
    ],
    viva: [
      {
        question: "Distance vector or link state: what's the difference?",
        answer:
          "With distance vector a router knows only what its neighbours say. With link state every router knows the whole map and works out the ways itself.",
      },
      {
        question: "What is counting to infinity?",
        answer:
          "After a failure two routers can keep believing each other and raise the count step by step. RIP ends it at 16, and split horizon avoids the simple case: never tell a neighbour what you learned from it.",
      },
      {
        question: "Why does nobody use RIP in a large network?",
        answer:
          "At most 15 hops, slow to notice failures, and it ignores the speed of the lines. OSPF and BGP took its place.",
      },
    ],
  },
  {
    id: "vlan",
    title: "VLANs: Two Networks on One Switch",
    aim: "Separate staff and students on the same switch, then let a router join them.",
    theory: [
      "A **VLAN** cuts one switch into several that know nothing of each other. A broadcast in VLAN 10 never reaches VLAN 20, even on the same device.",
      "A port for a computer belongs to one VLAN: an **access port**. A cable between two switches carries all of them, with the number written on each frame: a **trunk**, as 802.1Q describes it.",
      "VLANs are separate networks, so talking between them needs a router, exactly as if they had their own switches.",
    ],
    start: [
      "add pc pc1 10 78 Staff 1",
      "add pc pc2 34 78 Student 1",
      "add switch sw1 24 42 Switch 1",
      "add switch sw2 74 42 Switch 2",
      "add pc pc3 64 78 Staff 2",
      "add pc pc4 90 78 Student 2",
      "cable pc1 sw1",
      "cable pc2 sw1",
      "cable sw1 sw2",
      "cable pc3 sw2",
      "cable pc4 sw2",
      "pc1: ipconfig 192.168.10.11 255.255.255.0",
      "pc2: ipconfig 192.168.10.21 255.255.255.0",
      "pc3: ipconfig 192.168.10.12 255.255.255.0",
      "pc4: ipconfig 192.168.10.22 255.255.255.0",
    ],
    steps: [
      {
        text: "Everybody can still reach everybody. Ping from **Student 1** to Staff 1, `192.168.10.11`.",
        why: "All ports are in VLAN 1 when a switch comes out of the box.",
        how: ["pc2: ping 192.168.10.11"],
        done: ran("pc2", "ping 192.168.10.11", "ok"),
      },
      {
        text: "Put staff into **VLAN 10** and students into **VLAN 20** on Switch 1. `show interfaces` tells you which port is whose. Then for each: `configure terminal`, `interface f1`, `switchport access vlan 10`.",
        why: "The VLAN belongs to the port, not to the computer. Whoever plugs in there is in that VLAN.",
        how: [
          "sw1: enable; show interfaces; configure terminal; interface f1; switchport access vlan 10; interface f2; switchport access vlan 20; end",
        ],
        done: all(vlan("sw1", "pc1", 10), vlan("sw1", "pc2", 20)),
      },
      {
        text: "Do the same on **Switch 2**: Staff 2 into 10, Student 2 into 20.",
        why: "The number must be the same on both switches: it's what the frame carries over the trunk.",
        how: [
          "sw2: enable; configure terminal; interface f2; switchport access vlan 10; interface f3; switchport access vlan 20; end",
        ],
        done: all(vlan("sw2", "pc3", 10), vlan("sw2", "pc4", 20)),
      },
      {
        text: "Test it: ping Staff 1 from **Student 1** again, then ping Staff 2, `192.168.10.12`, from **Staff 1**.",
        why: "Student 1's question never leaves VLAN 20. Staff 1 reaches Staff 2 over the trunk, on another switch.",
        how: ["pc2: ping 192.168.10.11", "pc1: ping 192.168.10.12"],
        done: all(ran("pc2", "ping 192.168.10.11", "no"), ran("pc1", "ping 192.168.10.12", "ok")),
      },
      {
        text: "Students get a network of their own. Change Student 1 to `192.168.20.21` and Student 2 to `192.168.20.22`, mask `255.255.255.0`, gateway `192.168.20.1`. Give Staff 1 the gateway `192.168.10.1`.",
        why: "One VLAN, one IP network: that's the rule everywhere. Otherwise a router has nothing to route between.",
        how: [
          "pc2: ipconfig 192.168.20.21 255.255.255.0 192.168.20.1",
          "pc4: ipconfig 192.168.20.22 255.255.255.0 192.168.20.1",
          "pc1: ipconfig 192.168.10.11 255.255.255.0 192.168.10.1",
        ],
        done: all(
          has("pc2", "192.168.20.21"),
          has("pc4", "192.168.20.22"),
          gateway("pc2", "192.168.20.1"),
          gateway("pc1", "192.168.10.1"),
        ),
      },
      {
        text: "Add a **router** with two cables to the switches: one into Switch 1 and one into Switch 2. Put its first port into VLAN 10 and its second into VLAN 20, give them `192.168.10.1` and `192.168.20.1`, and ping Student 1 from **Staff 1**.",
        why: "This is inter-VLAN routing with a port for each VLAN. With many VLANs one uses a single trunk to the router, or a switch that can route.",
        how: [
          "add router r1 50 12 R1",
          "cable r1 sw1 10",
          "cable r1 sw2 20",
          "r1: enable; configure terminal; interface g0; ip address 192.168.10.1 255.255.255.0; interface g1; ip address 192.168.20.1 255.255.255.0; end",
          "pc1: ping 192.168.20.21",
        ],
        done: ran("pc1", "ping 192.168.20.21", "ok"),
      },
    ],
    viva: [
      {
        question: "Access port or trunk: what's the difference?",
        answer:
          "An access port belongs to one VLAN and sends plain frames. A trunk carries many, and marks each frame with its VLAN number.",
      },
      {
        question: "How many VLANs can there be?",
        answer: "The number has 12 bits, so 4096, of which 1 to 4094 can be used.",
      },
      {
        question: "What's a broadcast domain?",
        answer: "All devices that hear a broadcast. Every VLAN is one, and a router is its border.",
      },
    ],
  },
  {
    id: "dhcp",
    title: "DHCP: Addresses Without Typing",
    aim: "Let a server lend addresses, and follow the four messages.",
    theory: [
      "Nobody types addresses into phones. **DHCP** lends them: address, mask, gateway and name server together, for a time called the **lease**.",
      "Four messages do it, remembered as **DORA**: Discover, Offer, Request, Acknowledge. The first goes to everybody, because a new device knows nobody.",
      "A broadcast doesn't cross a router. So each network needs a DHCP server, or a router that passes the question on, a **relay**.",
    ],
    start: [
      "add pc pc1 14 76 Laptop",
      "add pc pc2 40 76 Phone",
      "add switch sw1 40 40 Switch 1",
      "add server srv 74 30 Server",
      "cable pc1 sw1",
      "cable pc2 sw1",
      "cable srv sw1",
    ],
    steps: [
      {
        text: "Type `ipconfig /renew` on the **Laptop** while there's no DHCP server yet.",
        why: "Nobody offers anything. A real computer then gives itself an address that begins with 169.254: when you see one, look for the DHCP server.",
        how: ["pc1: ipconfig /renew"],
        done: ran("pc1", "ipconfig /renew", "no"),
      },
      {
        text: "Give the **Server** the fixed address `192.168.5.2` with mask `255.255.255.0`.",
        why: "Servers, routers and printers get fixed addresses: others must be able to find them.",
        how: ["srv: ipconfig 192.168.5.2 255.255.255.0"],
        done: has("srv", "192.168.5.2"),
      },
      {
        text: "Let it lend addresses: choose the Server, open “What it offers”, and set the pool to begin at `192.168.5.100`, `/24`, gateway `192.168.5.1`, DNS `192.168.5.2`.",
        why: "The pool begins at .100, so the addresses below stay free for fixed ones.",
        how: ["serve srv pool 192.168.5.100/24 192.168.5.1 192.168.5.2"],
        done: (world) => deviceIn(world.network, "srv")?.pool?.from === "192.168.5.100",
      },
      {
        text: "Ask again on the **Laptop**, and follow the four messages.",
        why: "Discover and Request go to everybody, Offer and Acknowledge come from the server.",
        how: ["pc1: ipconfig /renew"],
        done: ran("pc1", "ipconfig /renew", "ok"),
      },
      {
        text: "Now the **Phone**. Which address does it get? Then ping the Laptop from it.",
        why: "The next free one, .101. The server keeps a list, so no address is lent twice.",
        how: ["pc2: ipconfig /renew", "pc2: ping 192.168.5.100"],
        done: all(ran("pc2", "ipconfig /renew", "ok"), ran("pc2", "ping 192.168.5.100", "ok")),
      },
    ],
    viva: [
      {
        question: "Which transport protocol and ports does DHCP use?",
        answer:
          "UDP: port 67 at the server and 68 at the client. TCP can't work before there's an address.",
      },
      {
        question: "What happens when half the lease is over?",
        answer:
          "The device asks the same server to extend it. If that fails, it asks everybody later on, and gives the address up at the end.",
      },
      {
        question: "Can a stranger run a DHCP server in your network?",
        answer:
          "Yes, and send people to a wrong gateway. Switches guard against it by accepting offers only from known ports: DHCP snooping.",
      },
    ],
  },
  {
    id: "website",
    title: "What Happens When You Open a Website",
    aim: "Follow one click through DNS, TCP and HTTP: the favourite question of interviewers.",
    theory: [
      "You type a name. The browser needs an address, so it asks **DNS** first.",
      "Then it opens a connection with **TCP**: SYN, SYN + ACK, ACK. After these three messages both sides know that both ways work.",
      "Only then comes the **HTTP** request, `GET /`, and the answer `200 OK` with the page. With https a TLS handshake happens in between, so that nobody on the way can read along.",
    ],
    start: [
      "add pc pc1 10 72 Laptop",
      "add switch sw1 28 40 Switch 1",
      "add server dns 28 12 Name server",
      "add router r1 54 40 R1",
      "add server web 86 40 Web server",
      "cable pc1 sw1",
      "cable dns sw1",
      "cable sw1 r1",
      "cable r1 web",
      "pc1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.1",
      "dns: ipconfig 192.168.1.2 255.255.255.0 192.168.1.1",
      "web: ipconfig 203.0.113.10 255.255.255.0 203.0.113.1",
      "r1: enable; configure terminal; interface g0; ip address 192.168.1.1 255.255.255.0; interface g1; ip address 203.0.113.1 255.255.255.0",
      "serve web page <h1>Campus Library</h1><p>Open from 8 to 20.</p>",
    ],
    steps: [
      {
        text: "Open the page by its address on the **Laptop**: `curl 203.0.113.10`",
        why: "The network is fine: a page came back. Whatever goes wrong with names later isn't the network's fault.",
        how: ["pc1: curl 203.0.113.10"],
        done: ran("pc1", "curl 203.0.113.10", "ok"),
      },
      {
        text: "Now by name: `curl www.library.in`. Read why it fails.",
        why: "Nobody told the Laptop whom to ask for names.",
        how: ["pc1: curl www.library.in"],
        done: ran("pc1", "curl www.library.in", "no"),
      },
      {
        text: "Set the name server on the **Laptop** (`dns 192.168.1.2`). On the **Name server**, under “What it offers”, add the name `www.library.in` with the address `203.0.113.10`.",
        why: "That entry is an A record. AAAA is the same for IPv6, CNAME points one name to another.",
        how: ["pc1: dns 192.168.1.2", "serve dns name www.library.in 203.0.113.10"],
        done: (world) =>
          deviceIn(world.network, "pc1")?.dns === "192.168.1.2" &&
          deviceIn(world.network, "dns")?.names?.["www.library.in"] === "203.0.113.10",
      },
      {
        text: "Look the name up alone: `nslookup www.library.in`",
        why: "This splits the problem: if nslookup works and the page doesn't, DNS isn't to blame.",
        how: ["pc1: nslookup www.library.in"],
        done: ran("pc1", "nslookup www.library.in", "ok"),
      },
      {
        text: "Now open `www.library.in` and go through every step slowly. Name each protocol as it comes.",
        why: "ARP, DNS over UDP, TCP's three steps, HTTP. If you can tell this in two minutes, you can answer the interview question.",
        how: ["pc1: curl www.library.in"],
        done: ran("pc1", "curl www.library.in", "ok"),
      },
    ],
    viva: [
      {
        question: "Why does DNS mostly use UDP?",
        answer:
          "One short question, one short answer: a handshake would cost more than the content. For long answers and zone copies it uses TCP.",
      },
      {
        question: "What does TCP give that UDP doesn't?",
        answer:
          "Order, repeats when something is lost, and control of the speed. The price is the handshake and some delay.",
      },
      {
        question: "Where can the answer to a DNS question already be waiting?",
        answer:
          "In the browser, in the operating system, and at the provider's resolver: each keeps answers for the time the record allows, its TTL.",
      },
    ],
  },
  {
    id: "faults",
    title: "Find the Four Faults",
    aim: "A colleague set this up in a hurry. Find what's wrong, one layer after the other.",
    theory: [
      "Looking for faults has an order. **Cable** first, then **address and mask**, then **gateway**, then **routes**, then **names**. Change one thing, test, and only then the next.",
      "Ping is your ruler: your own address, the neighbour, the gateway, the far side. The first ping that fails shows where to look.",
    ],
    start: [
      "add pc pc1 8 78 PC 1",
      "add pc pc2 32 78 PC 2",
      "add switch sw1 20 46 Switch 1",
      "add router r1 38 18 R1",
      "add router r2 64 18 R2",
      "add server web 88 58 Web server",
      "cable pc1 sw1",
      "cable pc2 sw1",
      "cable sw1 r1",
      "cable r1 r2",
      "cable r2 web",
      "pc1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.254",
      "pc2: ipconfig 192.168.2.11 255.255.255.0 192.168.1.1",
      "web: ipconfig 172.16.0.10 255.255.255.0 172.16.0.1",
      "r1: enable; configure terminal; interface g0; ip address 192.168.1.1 255.255.255.0; interface g1; ip address 10.0.0.1 255.255.255.252; exit; ip route 172.16.0.0 255.255.255.0 10.0.0.1",
      "r2: enable; configure terminal; interface g0; ip address 10.0.0.2 255.255.255.252; interface g1; ip address 172.16.0.1 255.255.255.0",
    ],
    steps: [
      {
        text: "**PC 1** and **PC 2** can't reach each other. Find out why, and repair it.",
        why: "PC 2 had an address of another network, 192.168.2.11. One wrong number, and it's not a neighbour any more.",
        how: ["pc2: ipconfig 192.168.1.11 255.255.255.0 192.168.1.1"],
        done: reaches("pc1", "pc2"),
      },
      {
        text: "**PC 1** can't leave its network. PC 2 can. Compare their settings.",
        why: "PC 1's gateway was .254, and nobody has that address. The router is .1.",
        how: ["pc1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.1"],
        done: gateway("pc1", "192.168.1.1"),
      },
      {
        text: "Now the packet reaches **R1** and stops there. Look at its routing table.",
        why: "The next hop was R1's own address. It must be the neighbour's: 10.0.0.2.",
        how: ["r1: enable; configure terminal; ip route 172.16.0.0 255.255.255.0 10.0.0.2; end"],
        done: route("r1", "172.16.0.0", 24, "10.0.0.2"),
      },
      {
        text: "The request arrives at the **Web server**, and no answer comes back. One fault is left.",
        why: "R2 didn't know the way back to 192.168.1.0. Every way needs a way back.",
        how: ["r2: enable; configure terminal; ip route 192.168.1.0 255.255.255.0 10.0.0.1; end"],
        done: all(reaches("pc1", "web"), reaches("pc2", "web")),
      },
      {
        text: "Prove it: ping `172.16.0.10` from **PC 1**.",
        why: "A repair is finished when the test that failed before works now. Write down what it was: the next one will thank you.",
        how: ["pc1: ping 172.16.0.10"],
        done: ran("pc1", "ping 172.16.0.10", "ok"),
      },
    ],
    viva: [
      {
        question: "Ping to the gateway works, ping to a far server doesn't. Where do you look?",
        answer:
          "At routing and at the far side: cable, address and gateway of this computer are fine.",
      },
      { question: "Ping by address works, by name it doesn't. What is it?", answer: "DNS." },
      {
        question: "One computer in a room has no network, the others do. What's first?",
        answer:
          "Its cable and the switch port, then its address. Whatever is shared by all can't be the cause.",
      },
    ],
  },
];
