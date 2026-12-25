import {
  broadcastOf,
  ipToNumber,
  maskOf,
  networkOf,
  numberToIp,
  type Difficulty,
  type JsonValue,
  type SolveType,
} from "@witness/shared";
import {
  family,
  made,
  problem,
  sum,
  whole,
  word,
  type Family,
  type Gen,
  type Problem,
  type Rng,
  type Spec,
} from "../kit.js";

/** Computer networks in code: addresses, checks, windows, routes and queues. */

const one = <A extends JsonValue[]>(
  slug: string,
  title: string,
  level: Difficulty,
  module: number,
  tags: string[],
  text: string | string[],
  params: Spec<A>["params"],
  returns: SolveType,
  solve: (...args: A) => JsonValue,
  hints: [string, string, string],
  mistake: string,
  more: Partial<Spec<A>> = {},
) =>
  problem<A>({
    slug,
    title,
    level,
    module,
    tags,
    text,
    name: "solve",
    params,
    returns,
    solve,
    hints,
    mistake,
    ...more,
  });
const num = (ip: string) => ipToNumber(ip) ?? 0;
const ipOf = (r: Rng) =>
  [r.pick([10, 172, 192, 100, 203]), r.int(0, 255), r.int(0, 255), r.int(1, 254)].join(".");
const ipGen: Gen<string> = made("an IPv4 address such as 192.168.1.10", ipOf, [
  "10.0.0.1",
  "255.255.255.254",
]);
const prefixGen = whole(18, 30);

/* ------------------------------------------------------------------------------ Addresses */

const ADDRESS: {
  id: string;
  name: string;
  text: string;
  returns: SolveType;
  level: Difficulty;
  get: (ip: number, p: number) => JsonValue;
  hint: string;
}[] = [
  {
    id: "network",
    name: "The Network's Address",
    text: "Return the address of its network: all bits behind the prefix are 0.",
    returns: "string",
    level: "easy",
    get: (ip, p) => numberToIp(networkOf(ip, p)),
    hint: "Turn the address into one number of 32 bits, and clear the last 32 - prefix bits.",
  },
  {
    id: "broadcast",
    name: "The Broadcast Address",
    text: "Return the broadcast address of its network: all bits behind the prefix are 1.",
    returns: "string",
    level: "easy",
    get: (ip, p) => numberToIp(broadcastOf(ip, p)),
    hint: "It's the network's address plus 2^(32 - prefix) - 1.",
  },
  {
    id: "first",
    name: "The First Device",
    text: "Return the first address a device in this network may have.",
    returns: "string",
    level: "easy",
    get: (ip, p) => numberToIp(networkOf(ip, p) + 1),
    hint: "The network's address itself is taken.",
  },
  {
    id: "last",
    name: "The Last Device",
    text: "Return the last address a device in this network may have.",
    returns: "string",
    level: "easy",
    get: (ip, p) => numberToIp(broadcastOf(ip, p) - 1),
    hint: "The last address of all is the broadcast.",
  },
  {
    id: "mask",
    name: "Prefix to Mask",
    text: "Return the subnet mask in four numbers, such as 255.255.255.0.",
    returns: "string",
    level: "easy",
    get: (_, p) => maskOf(p),
    hint: "`prefix` ones, then zeros. The address itself doesn't matter.",
  },
  {
    id: "wildcard",
    name: "The Wildcard Mask",
    text: "Return the wildcard mask: the subnet mask with every bit flipped, as routers use it in access lists.",
    returns: "string",
    level: "easy",
    get: (_, p) => numberToIp(2 ** (32 - p) - 1),
    hint: "For each of the four numbers: 255 minus the mask's number.",
  },
  {
    id: "hosts",
    name: "How Many Devices?",
    text: "Return how many devices the network can hold: all addresses except the network's own and the broadcast.",
    returns: "int",
    level: "easy",
    get: (_, p) => 2 ** (32 - p) - 2,
    hint: "2^(32 - prefix), minus two.",
  },
  {
    id: "place",
    name: "Which One Is It?",
    text: "Return the number of this device in its network: 0 for the network's own address, 1 for the first device, and so on.",
    returns: "int",
    level: "medium",
    get: (ip, p) => ip - networkOf(ip, p),
    hint: "It's the part behind the prefix.",
  },
  {
    id: "next",
    name: "The Next Network",
    text: "Return the address of the network of the same size that comes right after this one.",
    returns: "string",
    level: "medium",
    get: (ip, p) => numberToIp((networkOf(ip, p) + 2 ** (32 - p)) % 2 ** 32),
    hint: "One past the broadcast address. Mind the carry from one number into the next.",
  },
];
const addresses = (): Problem[] => [
  ...ADDRESS.map((ask) =>
    one<[string, number]>(
      `ip-${ask.id}`,
      ask.name,
      ask.level,
      3,
      ["IP addresses", "subnets"],
      [
        "A device has the address `ip` in a network with the given `prefix` (24 means /24).",
        ask.text,
      ],
      [
        ["ip", "string", ipGen],
        ["prefix", "int", prefixGen],
      ],
      ask.returns,
      (ip, p) => ask.get(num(ip), p),
      [
        ask.hint,
        "Work with one whole number, and turn it back into four at the end.",
        "number = a × 256³ + b × 256² + c × 256 + d.",
      ],
      "Working on the last of the four numbers only: a prefix below 24 reaches further.",
    ),
  ),
  one<[string]>(
    "ip-number",
    "An Address as One Number",
    "easy",
    3,
    ["IP addresses", "bits"],
    "Return the IPv4 address `ip` as one whole number.",
    [["ip", "string", ipGen]],
    "long",
    num,
    ["Cut at the dots.", "result = result × 256 + part.", "It fits into 32 bits without a sign."],
    "Using a signed 32-bit number: addresses above 127.255.255.255 would turn negative.",
  ),
  one<[number]>(
    "number-ip",
    "One Number as an Address",
    "easy",
    3,
    ["IP addresses", "bits"],
    "Return the whole number `value` as an IPv4 address.",
    [
      [
        "value",
        "long",
        made("a whole number from 0 to 4,294,967,295", (r: Rng) => num(ipOf(r)), [0, 4294967295]),
      ],
    ],
    "string",
    numberToIp,
    [
      "Divide by 256 again and again.",
      "The remainders are the four parts, the last one first.",
      "Or shift by 24, 16, 8 and 0.",
    ],
    "Giving the parts in the wrong order.",
  ),
  one<[string]>(
    "ip-valid",
    "Is It an Address?",
    "medium",
    3,
    ["IP addresses", "parsing"],
    "Return true if `text` is a valid IPv4 address: exactly four whole numbers from 0 to 255 with dots between them, no signs, no spaces and no zeros in front (0 itself is fine).",
    [
      [
        "text",
        "string",
        made(
          "1 to 40 characters",
          (r: Rng) => {
            const p = [r.int(0, 299), r.int(0, 255), r.int(0, 255), r.int(0, 255)].map(String);
            if (r.next() < 0.2) p[1] = `0${p[1]}`;
            if (r.next() < 0.15) p.pop();
            if (r.next() < 0.1) p[2] = "a";
            return p.join(".");
          },
          ["1.2.3.4", "1.2.3", "1.2.3.4.5", "1..2.3"],
        ),
      ],
    ],
    "bool",
    (t) => ipToNumber(t) !== null,
    [
      "Cut at the dots: exactly four parts.",
      "Every part holds only digits, and at least one.",
      "No zero in front unless the part is 0.",
    ],
    "Accepting an empty part, or 256.",
  ),
  one<[string, string, number]>(
    "ip-same",
    "Can They Talk Directly?",
    "easy",
    3,
    ["subnets"],
    "Two devices `a` and `b` both use the given `prefix`. Return true if they're in the same network, so that they need no router.",
    [
      ["a", "string", ipGen],
      ["b", "string", ipGen],
      ["prefix", "int", prefixGen],
    ],
    "bool",
    (a, b, p) => networkOf(num(a), p) === networkOf(num(b), p),
    [
      "Work out the network of each.",
      "Compare the two.",
      "Every device does exactly this before it sends.",
    ],
    "Comparing the first three numbers whatever the prefix is.",
    {
      fit: ([a, b, p]) => {
        const base = num(a);
        return [
          a,
          (base + p) % 2
            ? b
            : numberToIp(networkOf(base, p) + ((num(b) % (2 ** (32 - p) - 2)) + 1)),
          p,
        ];
      },
    },
  ),
  one<[string]>(
    "ip-kind",
    "What Kind of Address?",
    "medium",
    3,
    ["IP addresses"],
    'Return the kind of the address `ip`: "private" for 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16; "loopback" for 127.0.0.0/8; "link-local" for 169.254.0.0/16; "multicast" for 224.0.0.0/4; otherwise "public".',
    [
      [
        "ip",
        "string",
        made(
          "an IPv4 address",
          (r: Rng) => {
            const [a, b] = r.pick([
              [10, r.int(0, 255)],
              [172, r.int(10, 35)],
              [192, r.pick([168, 167])],
              [127, 0],
              [169, 254],
              [r.int(224, 239), 1],
              [8, 8],
              [49, 36],
            ]) as [number, number];
            return `${a}.${b}.${r.int(0, 255)}.${r.int(1, 254)}`;
          },
          ["172.32.0.1", "172.31.255.254"],
        ),
      ],
    ],
    "string",
    (ip) => {
      const n = num(ip),
        inside = (net: string, p: number) => networkOf(n, p) === num(net);
      return inside("10.0.0.0", 8) || inside("172.16.0.0", 12) || inside("192.168.0.0", 16)
        ? "private"
        : inside("127.0.0.0", 8)
          ? "loopback"
          : inside("169.254.0.0", 16)
            ? "link-local"
            : inside("224.0.0.0", 4)
              ? "multicast"
              : "public";
    },
    [
      "Write one function: is this address inside a network?",
      "172.16.0.0/12 goes up to 172.31.255.255.",
      "/4 for multicast: the first number is 224 to 239.",
    ],
    "Taking all of 172.x.x.x as private.",
  ),
  one<[number]>(
    "prefix-for",
    "The Smallest Network",
    "medium",
    3,
    ["subnets"],
    "`devices` devices need a network of their own. Return the longest prefix (the smallest network) that has room for them, with one address each for the network and the broadcast. At most /30.",
    [["devices", "int", whole(1, 500, 60000)]],
    "int",
    (d) => {
      let p = 30;
      while (2 ** (32 - p) - 2 < d) p -= 1;
      return p;
    },
    [
      "Begin with /30, which has room for 2.",
      "Each step to a shorter prefix doubles the size.",
      "Compare with 2^(32 - prefix) - 2.",
    ],
    "Forgetting the two addresses that no device may have.",
  ),
  one<[string, number, number]>(
    "split",
    "Cut a Network Into Equal Parts",
    "medium",
    3,
    ["subnets"],
    "The network `network` with the given `prefix` is cut into 2^`bits` equal parts. Return the addresses of these parts in ascending order.",
    [
      [
        "network",
        "string",
        made(
          "the address of a network",
          (r: Rng) => `${r.pick([10, 172, 192])}.${r.int(0, 255)}.${r.int(0, 255)}.0`,
          ["192.168.1.0"],
        ),
      ],
      ["prefix", "int", whole(24, 26)],
      ["bits", "int", whole(1, 3, 4)],
    ],
    "string[]",
    (n, p, b) =>
      Array.from({ length: 2 ** b }, (_, i) => numberToIp(num(n) + i * 2 ** (32 - p - b))),
    [
      "The new prefix is prefix + bits.",
      "Each part has 2^(32 - new prefix) addresses.",
      "Add that size again and again.",
    ],
    "Adding the size of the old network.",
  ),
  one<[string[]]>(
    "supernet",
    "One Route for All",
    "hard",
    6,
    ["routing", "summarising"],
    "`networks` are addresses of /24 networks. Return the longest prefix that covers all of them with one route (24 if they're all the same).",
    [
      [
        "networks",
        "string[]",
        made(
          "1 to 100 addresses of /24 networks",
          (r: Rng, big: boolean) => {
            const base = `10.${r.int(0, 200)}`,
              at = r.int(0, 200);
            return r.many(big ? 60 : r.int(2, 5), () => `${base}.${at + r.int(0, big ? 50 : 7)}.0`);
          },
          [["10.1.1.0"], ["10.0.0.0", "10.255.0.0"]],
        ),
      ],
    ],
    "int",
    (l) => {
      let p = 24;
      const ns = l.map(num);
      while (new Set(ns.map((v) => networkOf(v, p))).size > 1) p -= 1;
      return p;
    },
    [
      "Which bits do all addresses share from the left?",
      "Shorten the prefix until all give the same network.",
      "The smallest and the largest are enough to compare.",
    ],
    "Counting the networks instead of comparing their bits.",
  ),
  one<[string, string[]]>(
    "route",
    "The Longest Match Wins",
    "hard",
    6,
    ["routing", "longest prefix"],
    '`routes` are texts such as "10.1.0.0/16 r2": a network and the next router. Return the next router for the address `ip`: of all routes whose network holds it, the one with the longest prefix. If there\'s none, return "drop". No two routes have the same network and prefix.',
    [
      [
        "ip",
        "string",
        made("an IPv4 address", (r: Rng) => `10.${r.int(0, 3)}.${r.int(0, 3)}.${r.int(1, 254)}`, [
          "8.8.8.8",
        ]),
      ],
      [
        "routes",
        "string[]",
        made(
          "1 to 60 routes",
          (r: Rng, big: boolean) => {
            const seen = new Map<string, string>();
            for (let i = 0; i < (big ? 50 : r.int(4, 5)); i += 1) {
              const p = r.pick([0, 8, 14, 16, 22, 24, 26]);
              const net = numberToIp(
                networkOf(num(`10.${r.int(0, 3)}.${r.int(0, 3)}.${r.int(0, 255)}`), p),
              );
              seen.set(`${net}/${p}`, `r${i + 1}`);
            }
            return [...seen].map(([k, v]) => `${k} ${v}`);
          },
          [["0.0.0.0/0 r1"]],
        ),
      ],
    ],
    "string",
    (ip, routes) => {
      let best = -1,
        out = "drop";
      for (const r of routes) {
        const [net = "", hop = ""] = r.split(" ");
        const [a = "", p = "0"] = net.split("/");
        const n = Number(p);
        if (n > best && (n === 0 || networkOf(num(ip), n) === num(a))) {
          best = n;
          out = hop;
        }
      }
      return out;
    },
    [
      "Test each route: does its network hold the address?",
      "Keep the one with the longest prefix.",
      "0.0.0.0/0 holds everything: the default route.",
    ],
    "Taking the first route that matches.",
  ),
];

/* --------------------------------------------------------------------------- Finding errors */

const bits = (least = 1, small: [number, number] = [6, 10], most = 200): Gen<string> =>
  word("01", { least, small, most, say: "characters, 0 or 1" });
const ones = (s: string) => [...s].filter((c) => c === "1").length;
const divide = (data: string, by: string): string => {
  const d = [...data].map(Number);
  for (let i = 0; i + by.length <= d.length; i += 1)
    if (d[i]) for (let j = 0; j < by.length; j += 1) d[i + j] = (d[i + j] ?? 0) ^ Number(by[j]);
  return d.slice(d.length - by.length + 1).join("");
};
const POLY: Gen<string> = made(
  "a polynomial as bits, beginning and ending with 1, such as 1011",
  (r: Rng) => r.pick(["1011", "1101", "10011", "1001", "100101"]),
  ["11"],
);
const hamming = (data: string): number[] => {
  const out: number[] = [0];
  let at = 0;
  for (let i = 1; at < data.length; i += 1)
    out.push(Number.isInteger(Math.log2(i)) ? 0 : Number(data[at++]));
  for (let p = 1; p < out.length; p *= 2) {
    let x = 0;
    for (let i = 1; i < out.length; i += 1) if (i & p) x ^= out[i] ?? 0;
    out[p] = x;
  }
  return out.slice(1);
};
const errors = (): Problem[] => [
  one<[string]>(
    "parity",
    "The Parity Bit",
    "easy",
    2,
    ["parity"],
    "Return `data` with one more bit at its end, so that the number of 1 is even.",
    [["data", "string", bits()]],
    "string",
    (d) => d + (ones(d) % 2),
    ["Count the ones.", "Odd: add a 1. Even: add a 0.", "One flipped bit is noticed, two aren't."],
    "Making the number of 1 odd.",
  ),
  one<[string[]]>(
    "parity-rows",
    "Which Bit Flipped?",
    "medium",
    2,
    ["parity", "grid"],
    "`rows` are texts of equal length from a block in which every row and every column has an even number of 1. At most one bit has flipped on the way. Return `[row, column]` of the flipped bit, or `[-1, -1]`.",
    [
      [
        "rows",
        "string[]",
        made(
          "2 to 30 rows of 2 to 30 characters, 0 or 1",
          (r: Rng, big: boolean) => {
            const [h, w] = big ? [20, 20] : [r.int(3, 4), r.int(4, 5)];
            const g = r.many(h - 1, () => {
              const row = r.many(w - 1, () => r.int(0, 1));
              return [...row, sum(row) % 2];
            });
            g.push(Array.from({ length: w }, (_, c) => sum(g.map((x) => x[c] ?? 0)) % 2));
            if (r.next() < 0.8) {
              const row = g[r.int(0, h - 1)] ?? [];
              const c = r.int(0, w - 1);
              row[c] = 1 - (row[c] ?? 0);
            }
            return g.map((x) => x.join(""));
          },
          [
            ["00", "00"],
            ["10", "00"],
          ],
        ),
      ],
    ],
    "int[]",
    (g) => {
      const r = g.findIndex((x) => ones(x) % 2),
        w = g[0]?.length ?? 0;
      let c = -1;
      for (let i = 0; i < w; i += 1) if (g.filter((x) => x[i] === "1").length % 2) c = i;
      return r < 0 ? [-1, -1] : [r, c];
    },
    ["Which row has an odd number of 1?", "Which column?", "The flipped bit is where they cross."],
    "Looking at rows only, which tells that something's wrong but not where.",
  ),
  one<[string, string]>(
    "crc",
    "The CRC Remainder",
    "hard",
    2,
    ["CRC", "XOR"],
    "Append (length of `poly` - 1) zeros to `data` and divide by `poly` with XOR instead of minus. Return the remainder: the check bits that are sent along.",
    [
      ["data", "string", bits(1, [6, 9], 200)],
      ["poly", "string", POLY],
    ],
    "string",
    (d, p) => divide(d + "0".repeat(p.length - 1), p),
    [
      "Go from the left. Wherever a 1 stands, XOR the polynomial there.",
      "Stop when the polynomial no longer fits.",
      "The last (length - 1) bits are the remainder, zeros in front included.",
    ],
    "Cutting off zeros at the front of the remainder.",
  ),
  one<[string, string]>(
    "crc-check",
    "Did It Arrive Unharmed?",
    "hard",
    2,
    ["CRC", "XOR"],
    "`frame` is data followed by its check bits. Return true if dividing it by `poly` with XOR leaves only zeros.",
    [
      [
        "frame",
        "string",
        made(
          "1 to 200 characters, 0 or 1",
          (r: Rng, big: boolean) => r.many(big ? 180 : r.int(8, 12), () => r.int(0, 1)).join(""),
          ["0000", "1111"],
        ),
      ],
      ["poly", "string", POLY],
    ],
    "bool",
    (f, p) => !divide(f, p).includes("1"),
    [
      "The same division, without new zeros.",
      "An unharmed frame can be divided without a remainder.",
      "Test it with a frame you built yourself.",
    ],
    "Appending zeros again.",
    {
      fit: ([f, p]) => {
        const data = f.slice(0, Math.max(1, f.length - p.length));
        const good = data + divide(data + "0".repeat(p.length - 1), p);
        return [
          ones(f) % 3 === 0 && good.length > 2
            ? good[1] === "1"
              ? good[0] + "0" + good.slice(2)
              : good[0] + "1" + good.slice(2)
            : good,
          p,
        ];
      },
    },
  ),
  one<[number[]]>(
    "checksum",
    "The Internet Checksum",
    "medium",
    5,
    ["checksum", "bits"],
    "`words` are whole numbers of 16 bits. Add them up; whenever the sum needs more than 16 bits, add what's above to the lower 16 bits. Then flip all 16 bits. Return the result, as TCP, UDP and IP do it.",
    [
      [
        "words",
        "int[]",
        made(
          "1 to 500 whole numbers from 0 to 65,535",
          (r: Rng, big: boolean) => r.many(big ? 400 : r.int(3, 5), () => r.int(0, 65535)),
          [[0], [65535, 1]],
        ),
      ],
    ],
    "int",
    (w) => {
      let s = 0;
      for (const v of w) {
        s += v;
        s = (s & 65535) + (s >> 16);
      }
      return ~s & 65535;
    },
    [
      "sum = (sum & 65535) + (sum >> 16).",
      "Do it after every addition, or often enough at the end.",
      "Flipping 16 bits is 65535 - sum.",
    ],
    "Throwing the carry away instead of adding it back.",
  ),
  one<[string]>(
    "hamming",
    "A Code That Repairs Itself",
    "hard",
    2,
    ["Hamming code", "bits"],
    "Build the Hamming code of `data`. Places are counted from 1. The places 1, 2, 4, 8 … hold check bits, the others the data in order. Check bit p makes the number of 1 even over all places i with `i & p` not 0 (itself included). Return the whole code.",
    [["data", "string", bits(1, [4, 8], 100)]],
    "string",
    (d) => hamming(d).join(""),
    [
      "First put the data into the places that aren't powers of two.",
      "Then work out each check bit.",
      "For p = 2 the places are 2, 3, 6, 7, 10, 11 …",
    ],
    "Counting the places from 0.",
  ),
  one<[string]>(
    "hamming-fix",
    "Repair the Message",
    "hard",
    2,
    ["Hamming code", "bits"],
    "`code` is a Hamming code in which at most one bit has flipped. Places are counted from 1; the places 1, 2, 4, 8 … are check bits, and check bit p makes the number of 1 even over all places i with `i & p` not 0. Return the data without the check bits, repaired.",
    [
      [
        "code",
        "string",
        made(
          "3 to 120 characters, 0 or 1: a code with at most one flipped bit",
          (r: Rng, big: boolean) => {
            const c = hamming(r.many(big ? 100 : r.int(4, 7), () => r.int(0, 1)).join(""));
            if (r.next() < 0.85) {
              const i = r.int(0, c.length - 1);
              c[i] = 1 - (c[i] ?? 0);
            }
            return c.join("");
          },
          ["000", "111"],
        ),
      ],
    ],
    "string",
    (code) => {
      const c = [0, ...[...code].map(Number)];
      let bad = 0;
      c.forEach((v, i) => {
        if (v) bad ^= i;
      });
      if (bad && bad < c.length) c[bad] = 1 - (c[bad] ?? 0);
      return c.filter((_, i) => i > 0 && !Number.isInteger(Math.log2(i))).join("");
    },
    [
      "XOR the places of all 1.",
      "The result is the place of the flipped bit, or 0.",
      "Flip it, then leave out the places 1, 2, 4, 8 …",
    ],
    "Repairing after the check bits were taken out: then the places are wrong.",
  ),
  one<[string]>(
    "stuff",
    "Bit Stuffing",
    "medium",
    2,
    ["framing", "bits"],
    "A frame ends with the flag 01111110, so the data must never look like it: after five 1 in a row, a 0 is put in. Return `data` as it's sent.",
    [
      [
        "data",
        "string",
        made(
          "1 to 300 characters, 0 or 1",
          (r: Rng, big: boolean) =>
            r.many(big ? 280 : r.int(9, 14), () => (r.next() < 0.8 ? 1 : 0)).join(""),
          ["11111", "0"],
        ),
      ],
    ],
    "string",
    (d) => d.replace(/11111/g, "111110"),
    [
      "Count the ones in a row.",
      "At five, write a 0 and begin counting anew.",
      "Also when a 0 follows anyway.",
    ],
    "Putting in a 0 only when a sixth 1 follows.",
  ),
  one<[string]>(
    "unstuff",
    "Take the Stuffing Out",
    "medium",
    2,
    ["framing", "bits"],
    "In `data`, the sender put a 0 behind every five 1 in a row. Return what was meant.",
    [
      [
        "data",
        "string",
        made(
          "1 to 360 characters, 0 or 1",
          (r: Rng, big: boolean) =>
            r
              .many(big ? 280 : r.int(9, 14), () => (r.next() < 0.8 ? 1 : 0))
              .join("")
              .replace(/11111/g, "111110"),
          ["111110", "0"],
        ),
      ],
    ],
    "string",
    (d) => d.replace(/111110/g, "11111"),
    ["Count the ones in a row.", "After five, skip the next character.", "Begin counting anew."],
    "Skipping every 0 after a 1.",
  ),
  one<[string, string]>(
    "distance",
    "How Many Bits Differ?",
    "easy",
    2,
    ["Hamming distance"],
    "`a` and `b` are equally long. Return at how many places they differ.",
    [
      ["a", "string", bits()],
      ["b", "string", bits()],
    ],
    "int",
    (a, b) => [...a].filter((c, i) => c !== b[i]).length,
    ["Compare place by place.", "Count the differences.", "With numbers it's the ones in a XOR b."],
    "Stopping at the first difference.",
    { fit: ([a, b]) => [a, (b + a).slice(0, a.length)] },
  ),
  one<[string[]]>(
    "code-power",
    "How Many Errors Does the Code Notice?",
    "medium",
    2,
    ["Hamming distance"],
    "`codes` are the allowed words of a code, all equally long and different. Its distance d is the smallest number of places in which two of them differ. Return `[errors it surely notices, errors it can surely repair]`: d - 1, and (d - 1) / 2 rounded down.",
    [
      [
        "codes",
        "string[]",
        made(
          "2 to 60 different words of 0 and 1, equally long",
          (r: Rng, big: boolean) => {
            const len = big ? 24 : r.int(5, 7);
            const s = new Set<string>();
            while (s.size < (big ? 50 : r.int(3, 4)))
              s.add(r.many(len, () => r.int(0, 1)).join(""));
            return [...s];
          },
          [["000", "111"]],
        ),
      ],
    ],
    "int[]",
    (c) => {
      let d = 1e9;
      c.forEach((a, i) =>
        c.slice(i + 1).forEach((b) => {
          d = Math.min(d, [...a].filter((x, k) => x !== b[k]).length);
        }),
      );
      return [d - 1, Math.floor((d - 1) / 2)];
    },
    [
      "Compare every pair of words.",
      "Keep the smallest distance.",
      "To repair, the broken word must still be nearest to the right one.",
    ],
    "Taking the average distance.",
  ),
];

/* ---------------------------------------------------------------------------- TCP and windows */

type Tcp = { windows: number[]; limit: number };
/** Rounds of slow start and congestion avoidance; `lost` names rounds with a loss. */
function tcp(rounds: number, limit: number, events: string[], reno: boolean): Tcp {
  let w = 1,
    cap = limit;
  const windows: number[] = [];
  for (let i = 0; i < rounds; i += 1) {
    windows.push(w);
    const event = events[i] ?? "ok";
    if (event === "ok") w = w < cap ? Math.min(2 * w, cap) : w + 1;
    else {
      cap = Math.max(2, Math.floor(w / 2));
      w = event === "timeout" || !reno ? 1 : cap;
    }
  }
  return { windows, limit: cap };
}
const TCP_TEXT = (reno: boolean) =>
  `A TCP sender begins with a window of 1 segment and the threshold \`limit\`. \`rounds[i]\` says how round i went. After "ok" the window doubles while it's below the threshold (but never beyond it); at or above the threshold it grows by 1. After ${reno ? '"dup" (three equal acknowledgements) the threshold becomes half the window, rounded down, but at least 2, and the window becomes the new threshold. After "timeout" the threshold is set the same way, and the window goes back to 1' : '"dup" or "timeout" the threshold becomes half the window, rounded down, but at least 2, and the window goes back to 1'}.`;
const TCP_ASKS: {
  id: string;
  name: string;
  text: string;
  returns: SolveType;
  get: (t: Tcp) => JsonValue;
  hint: string;
}[] = [
  {
    id: "windows",
    name: "The Window, Round by Round",
    text: "Return the window of each round.",
    returns: "int[]",
    get: (t) => t.windows,
    hint: "Write the window down before you look at how the round went.",
  },
  {
    id: "sent",
    name: "Segments Sent",
    text: "Return how many segments are sent in all these rounds together.",
    returns: "int",
    get: (t) => sum(t.windows),
    hint: "One window full in each round.",
  },
  {
    id: "limit",
    name: "The Threshold at the End",
    text: "Return the threshold after the last round.",
    returns: "int",
    get: (t) => t.limit,
    hint: "It only changes when something is lost.",
  },
  {
    id: "most",
    name: "The Largest Window",
    text: "Return the largest window of all rounds.",
    returns: "int",
    get: (t) => Math.max(...t.windows),
    hint: "It's reached right before a loss, or at the end.",
  },
];
const roundsGen: Gen<string[]> = made(
  '1 to 200 texts: "ok", "dup" or "timeout"',
  (r: Rng, big: boolean) =>
    r.many(big ? 150 : r.int(8, 12), () => (r.next() < 0.84 ? "ok" : r.pick(["dup", "timeout"]))),
  [["ok"], ["timeout", "ok"]],
);
const windows = (): Problem[] => [
  ...[true, false].flatMap((reno) =>
    TCP_ASKS.map((ask) =>
      one<[number, string[]]>(
        `tcp-${reno ? "reno" : "tahoe"}-${ask.id}`,
        `TCP ${reno ? "Reno" : "Tahoe"}: ${ask.name}`,
        reno ? "hard" : "medium",
        5,
        ["TCP", "congestion control"],
        [TCP_TEXT(reno), ask.text],
        [
          ["limit", "int", whole(2, 16, 64)],
          ["rounds", "string[]", roundsGen],
        ],
        ask.returns,
        (limit, rounds) => ask.get(tcp(rounds.length, limit, rounds, reno)),
        [
          ask.hint,
          "Two variables: the window and the threshold.",
          "Doubling stops at the threshold: from 6 with a threshold of 8 it goes to 8, not to 12.",
        ],
        "Letting the window double beyond the threshold.",
      ),
    ),
  ),
  one<[number, number, number[]]>(
    "go-back",
    "Go Back N",
    "medium",
    5,
    ["sliding window", "ARQ"],
    "A sender has `total` segments, 0 to total - 1, and sends windows of up to `window` segments, always from the first one that isn't acknowledged. `lost` names segments that are lost the first time they're sent. When one is lost, the receiver throws away everything behind it in that window, and the next window begins with it. Return how many segments are sent in all.",
    [
      ["total", "int", whole(4, 9, 300)],
      ["window", "int", whole(2, 4, 16)],
      [
        "lost",
        "int[]",
        made(
          "0 to 60 different numbers",
          (r: Rng, big: boolean) => [
            ...new Set(r.many(big ? 40 : r.int(1, 3), () => r.int(0, big ? 299 : 8))),
          ],
          [[], [0]],
        ),
      ],
    ],
    "int",
    (n, w, lost) => {
      const gone = new Set(lost);
      let base = 0,
        sent = 0;
      while (base < n) {
        const end = Math.min(n, base + w);
        sent += end - base;
        let next = end;
        for (let i = base; i < end; i += 1)
          if (gone.has(i)) {
            gone.delete(i);
            next = i;
            break;
          }
        for (let i = next + 1; i < end; i += 1) gone.delete(i);
        base = next;
      }
      return sent;
    },
    [
      "Keep the first segment that isn't acknowledged.",
      "In each window, find the first loss.",
      "Segments behind it were sent too: they count, and this was their first time.",
    ],
    "Sending only the lost segment again: that's selective repeat.",
  ),
  one<[number, number[]]>(
    "next-ack",
    "Which One Is Missing?",
    "medium",
    5,
    ["TCP", "acknowledgements"],
    "A receiver expects segment `first` next. `segments` arrive in this order. After each one it answers with the number of the next segment it's still missing. Return these answers.",
    [
      ["first", "int", whole(0, 5)],
      [
        "segments",
        "int[]",
        made(
          "1 to 300 whole numbers",
          (r: Rng, big: boolean) => {
            const n = big ? 200 : r.int(6, 9),
              l = Array.from({ length: n }, (_, i) => i + r.int(0, 1));
            for (let i = 0; i < n / 3; i += 1) {
              const [a, b] = [r.int(0, n - 1), r.int(0, n - 1)];
              [l[a], l[b]] = [l[b] ?? 0, l[a] ?? 0];
            }
            return l;
          },
          [[0], [3, 3]],
        ),
      ],
    ],
    "int[]",
    (f, l) => {
      const have = new Set<number>();
      let next = f;
      return l.map((s) => {
        have.add(s);
        while (have.has(next)) next += 1;
        return next;
      });
    },
    [
      "Keep a set of what has arrived.",
      "Move on while the next one is there.",
      "Equal answers in a row tell the sender that something is missing.",
    ],
    "Answering with the number of the segment that just came.",
  ),
  one<[number, number[]]>(
    "triple",
    "Fast Retransmit",
    "medium",
    5,
    ["TCP", "acknowledgements"],
    "`acks` are the acknowledgements a sender gets. When the same number comes for the `need`-th time in a row after its first (so need + 1 equal ones), the sender sends that segment again at once. Return the segments it sends again, in order. A longer row counts once.",
    [
      ["need", "int", whole(2, 3)],
      [
        "acks",
        "int[]",
        made(
          "1 to 400 whole numbers, never falling",
          (r: Rng, big: boolean) => {
            let v = r.int(1, 4);
            return r.many(big ? 350 : r.int(10, 14), () => (v += r.next() < 0.35 ? 1 : 0));
          },
          [[1], [2, 2, 2, 2]],
        ),
      ],
    ],
    "int[]",
    (need, l) => {
      const out: number[] = [];
      let row = 0;
      l.forEach((v, i) => {
        row = i && l[i - 1] === v ? row + 1 : 0;
        if (row === need) out.push(v);
      });
      return out;
    },
    [
      "Count repeats of the same number.",
      "At exactly `need` repeats, note it.",
      "More repeats change nothing.",
    ],
    "Counting the first one as a repeat.",
  ),
  one<[number, number, number]>(
    "use-of-line",
    "How Full Is the Line?",
    "medium",
    2,
    ["throughput", "sliding window"],
    "Sending one frame takes `send` microseconds, and its acknowledgement comes `rtt` microseconds after the frame has been sent. The sender may have `window` frames under way. Return how much of the time the line is busy, in whole percent, rounded down (at most 100).",
    [
      ["send", "int", whole(1, 20, 100)],
      ["rtt", "int", whole(5, 100, 2000)],
      ["window", "int", whole(1, 7, 127)],
    ],
    "int",
    (s, r, w) => Math.min(100, Math.floor((100 * w * s) / (s + r))),
    [
      "One round lasts send + rtt.",
      "In it, window × send is used.",
      "More than 100% means the line is always busy.",
    ],
    "Leaving out the time to send the frame itself.",
  ),
  one<[number, number]>(
    "delay",
    "Sending and Travelling",
    "easy",
    1,
    ["delay", "bandwidth"],
    "A packet of `bytes` bytes is sent over a line of `mbps` megabits a second. Return how many microseconds it takes to put all its bits on the line, rounded up. (1 megabit = 1,000,000 bits.)",
    [
      ["bytes", "int", whole(40, 1500, 65535)],
      ["mbps", "int", whole(1, 100, 1000)],
    ],
    "int",
    (b, m) => Math.ceil((8 * b) / m),
    ["8 bits in a byte.", "Bits divided by megabits a second gives microseconds.", "Round up."],
    "Mixing up bits and bytes.",
  ),
  one<[number, number[], number[]]>(
    "path-delay",
    "Across Several Links",
    "medium",
    1,
    ["delay", "store and forward"],
    "A packet of `bits` bits crosses links one after the other. Link i carries `speeds[i]` bits in a microsecond and is `lengths[i]` microseconds long. Every router waits for the whole packet before it sends it on. Return the time until the last bit arrives, sending times rounded up for each link.",
    [
      ["bits", "int", whole(100, 2000, 12000)],
      [
        "speeds",
        "int[]",
        made(
          "1 to 50 numbers from 1 to 100",
          (r: Rng, big: boolean) => r.many(big ? 40 : r.int(2, 4), () => r.int(1, big ? 100 : 20)),
          [[1]],
        ),
      ],
      [
        "lengths",
        "int[]",
        made(
          "as many numbers from 0 to 1,000",
          (r: Rng, big: boolean) => r.many(big ? 40 : 4, () => r.int(0, big ? 1000 : 60)),
          [[5]],
        ),
      ],
    ],
    "int",
    (b, s, l) => s.reduce((t, v, i) => t + Math.ceil(b / v) + (l[i] ?? 0), 0),
    [
      "For each link: time to send + time to travel.",
      "Add them up over all links.",
      "Waiting for the whole packet is why every link counts the sending time anew.",
    ],
    "Counting the sending time once.",
    { fit: ([b, s, l]) => [b, s, s.map((_, i) => l[i] ?? 7)] },
  ),
  one<[number, number]>(
    "fragments",
    "Too Large for the Link",
    "medium",
    3,
    ["fragmentation", "MTU"],
    "An IP packet with `data` bytes of data must cross a link that carries at most `mtu` bytes per packet, 20 of them for the header. Every piece but the last carries a multiple of 8 bytes of data. Return the sizes of the data in the pieces.",
    [
      ["data", "int", whole(100, 5000, 60000)],
      ["mtu", "int", whole(68, 1500)],
    ],
    "int[]",
    (d, m) => {
      const max = Math.floor((m - 20) / 8) * 8;
      if (d <= m - 20) return [d];
      const out: number[] = [];
      let left = d;
      while (left > 0) {
        const now = left <= m - 20 ? left : max;
        out.push(now);
        left -= now;
      }
      return out;
    },
    [
      "Room for data = mtu - 20.",
      "Round it down to a multiple of 8 for all but the last piece.",
      "The last piece takes what's left.",
    ],
    "Forgetting that every piece has a header of its own.",
  ),
  one<[number[]]>(
    "rtt",
    "How Long Shall I Wait?",
    "medium",
    5,
    ["TCP", "timeout"],
    "TCP guesses the round trip time from `samples` in milliseconds. It begins with the first sample. For each later one: guess = (7 × guess + sample) / 8, rounded down. Return the guess after each sample.",
    [
      [
        "samples",
        "int[]",
        made(
          "1 to 300 whole numbers from 1 to 2,000",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(4, 6), () => r.int(20, big ? 2000 : 180)),
          [[50]],
        ),
      ],
    ],
    "int[]",
    (l) => {
      let g = l[0] ?? 0;
      return l.map((s, i) => (g = i ? Math.floor((7 * g + s) / 8) : s));
    },
    [
      "One variable: the guess.",
      "The old guess counts seven eighths.",
      "So one slow packet hardly changes it.",
    ],
    "Taking the plain average of all samples.",
  ),
];

/* ------------------------------------------------------------------------- Devices and queues */

const devices = (): Problem[] => [
  one<[string[]]>(
    "switch-learn",
    "A Switch Learns",
    "medium",
    2,
    ["switch", "MAC addresses"],
    'A switch knows nothing at first. `frames` are texts "port from to": a frame comes in at a port, sent by `from` for `to`. The switch notes the port of the sender. If it knows the port of the receiver, it sends the frame there only; otherwise it floods it to all other ports. Return how many frames are flooded.',
    [
      [
        "frames",
        "string[]",
        made(
          "1 to 400 frames, up to 26 devices",
          (r: Rng, big: boolean) =>
            r.many(big ? 300 : r.int(5, 8), () => {
              const n = big ? 25 : 3,
                a = r.int(0, n),
                b = (a + r.int(1, n)) % (n + 1);
              return `${(a % 8) + 1} ${String.fromCharCode(65 + a)} ${String.fromCharCode(65 + b)}`;
            }),
          [["1 A B"], ["1 A B", "2 B A"]],
        ),
      ],
    ],
    "int",
    (f) => {
      const know = new Map<string, string>();
      let n = 0;
      for (const x of f) {
        const [p = "", a = "", b = ""] = x.split(" ");
        know.set(a, p);
        if (!know.has(b)) n += 1;
      }
      return n;
    },
    [
      "Learn from the sender, look up the receiver.",
      "Learn first, then look up.",
      "The table only fills with devices that have sent something.",
    ],
    "Learning the receiver's port.",
  ),
  one<[string[], number]>(
    "arp-cache",
    "Who Has This Address?",
    "medium",
    3,
    ["ARP", "cache"],
    'A device sends packets at the times and to the addresses in `sent`, texts such as "12 10.0.0.5", in order of time. To send it needs the receiver\'s MAC address: it asks (one ARP request) unless it asked for the same address at most `keep` seconds ago. Return how many requests it sends.',
    [
      [
        "sent",
        "string[]",
        made(
          "1 to 300 texts",
          (r: Rng, big: boolean) => {
            let t = 0;
            return r.many(
              big ? 250 : r.int(6, 9),
              () => `${(t += r.int(0, 9))} 10.0.0.${r.int(1, big ? 30 : 3)}`,
            );
          },
          [["0 10.0.0.1"], ["0 10.0.0.1", "9 10.0.0.1"]],
        ),
      ],
      ["keep", "int", whole(3, 15, 60)],
    ],
    "int",
    (l, keep) => {
      const at = new Map<string, number>();
      let n = 0;
      for (const x of l) {
        const [t = "0", ip = ""] = x.split(" ");
        const last = at.get(ip);
        if (last === undefined || Number(t) - last > keep) {
          n += 1;
          at.set(ip, Number(t));
        }
      }
      return n;
    },
    [
      "Remember for each address when it was asked for.",
      "Using an entry doesn't make it younger.",
      "Ask again when more than `keep` seconds have passed.",
    ],
    "Setting the time at every use, not only when asking.",
  ),
  one<[string[], number]>(
    "dns-cache",
    "Answers From the Cache",
    "medium",
    6,
    ["DNS", "cache"],
    '`asked` are texts "time name ttl", in order of time: a browser wants a name, and if a server has to be asked, its answer is valid for `ttl` seconds (up to, but not at, time + ttl). A look into the cache costs 1 millisecond, asking a server `ask` milliseconds more. Return the total time in milliseconds.',
    [
      [
        "asked",
        "string[]",
        made(
          "1 to 300 texts",
          (r: Rng, big: boolean) => {
            let t = 0;
            return r.many(
              big ? 250 : r.int(5, 8),
              () =>
                `${(t += r.int(0, 8))} ${r.pick(["shop", "mail", "bank", "news"])}.in ${r.int(1, 20)}`,
            );
          },
          [["0 shop.in 5"], ["0 shop.in 5", "5 shop.in 5"]],
        ),
      ],
      ["ask", "int", whole(10, 60, 300)],
    ],
    "int",
    (l, ask) => {
      const until = new Map<string, number>();
      let ms = 0;
      for (const x of l) {
        const [t = "0", name = "", ttl = "0"] = x.split(" ");
        ms += 1;
        if (!((until.get(name) ?? -1) > Number(t))) {
          ms += ask;
          until.set(name, Number(t) + Number(ttl));
        }
      }
      return ms;
    },
    [
      "Keep for each name until when it's valid.",
      "Every question looks into the cache first.",
      "At exactly time + ttl the answer is no longer valid.",
    ],
    "Taking the ttl of a question that was answered from the cache.",
  ),
  one<[number, number, number[]]>(
    "token-bucket",
    "The Token Bucket",
    "hard",
    6,
    ["traffic shaping", "simulation"],
    "A bucket holds up to `size` tokens and is full at first. `rate` tokens come in at the start of each second from second 1 on (never above the size). In second i, `packets[i]` packets arrive; each needs a token, and those without one are thrown away. Return how many are thrown away in all.",
    [
      ["size", "int", whole(2, 10, 100)],
      ["rate", "int", whole(1, 4, 50)],
      [
        "packets",
        "int[]",
        made(
          "1 to 500 whole numbers from 0 to 200",
          (r: Rng, big: boolean) => r.many(big ? 400 : r.int(5, 8), () => r.int(0, big ? 120 : 9)),
          [[0], [200]],
        ),
      ],
    ],
    "int",
    (size, rate, p) => {
      let have = size,
        lost = 0;
      p.forEach((n, i) => {
        if (i) have = Math.min(size, have + rate);
        const go = Math.min(have, n);
        have -= go;
        lost += n - go;
      });
      return lost;
    },
    [
      "Second by second: fill, then serve.",
      "Fill at most up to the size.",
      "A burst is fine as long as tokens were saved up.",
    ],
    "Filling above the size of the bucket.",
  ),
  one<[number, number, number[]]>(
    "leaky-bucket",
    "The Leaky Bucket",
    "hard",
    6,
    ["traffic shaping", "simulation"],
    "In second i, `packets[i]` packets arrive at a queue with `size` places; those that find no place are lost. Then `rate` packets leave (or all, if there are fewer). Return `[lost, still in the queue at the end]`.",
    [
      ["size", "int", whole(2, 10, 100)],
      ["rate", "int", whole(1, 4, 50)],
      [
        "packets",
        "int[]",
        made(
          "1 to 500 whole numbers from 0 to 200",
          (r: Rng, big: boolean) => r.many(big ? 400 : r.int(5, 8), () => r.int(0, big ? 120 : 9)),
          [[0], [200]],
        ),
      ],
    ],
    "int[]",
    (size, rate, p) => {
      let q = 0,
        lost = 0;
      for (const n of p) {
        const take = Math.min(n, size - q);
        lost += n - take;
        q = Math.max(0, q + take - rate);
      }
      return [lost, q];
    },
    [
      "Arrive first, then leave.",
      "Room = size - what's in the queue.",
      "What goes out is even, however uneven it comes in.",
    ],
    "Letting packets leave before the new ones arrive.",
  ),
  one<[string, string, string[]]>(
    "nat",
    "Back Through the Router",
    "medium",
    3,
    ["NAT", "ports"],
    'A home router has the public address `home` and gives out ports from 5000 upwards. `out` are texts "ip:port": packets from inside, in order. The first packet of each ip:port gets the next free port, later ones the same. An answer comes to `home` at the port in `back`, a text such as "5001". Return the ip:port inside that gets it, or "drop".',
    [
      [
        "home",
        "string",
        made("an IPv4 address", (r: Rng) => `49.36.${r.int(1, 200)}.${r.int(1, 200)}`, [
          "49.36.1.1",
        ]),
      ],
      ["back", "string", made("a port", (r: Rng) => String(5000 + r.int(0, 5)), ["5000", "80"])],
      [
        "out",
        "string[]",
        made(
          "1 to 300 texts",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 200 : r.int(3, 6),
              () => `192.168.1.${r.int(2, big ? 40 : 4)}:${r.pick([4001, 4002, 51000])}`,
            ),
          [["192.168.1.2:4001"]],
        ),
      ],
    ],
    "string",
    (_, back, out) => [...new Set(out)][Number(back) - 5000] ?? "drop",
    [
      "Give each new ip:port the next number.",
      "The answer's port leads back to the list.",
      "An answer nobody asked for is dropped: that's why nobody can call in from outside.",
    ],
    "Giving a new port to every packet.",
  ),
  one<[number[][], number]>(
    "ttl",
    "Does the Packet Arrive?",
    "medium",
    3,
    ["TTL", "routing"],
    "`next[i]` is `[router]`: the router that router i sends everything on to, or `[-1]` if router i is the goal. A packet starts at router 0 with `ttl`. Every router it's sent on to takes 1 off; at 0 it's thrown away, also at the goal. Return the router where the journey ends: the goal, or the one that throws it away.",
    [
      [
        "next",
        "int[][]",
        made(
          "1 to 200 routers",
          (r: Rng, big: boolean) => {
            const n = big ? 150 : r.int(4, 6),
              goal = r.int(1, n - 1);
            return Array.from({ length: n }, (_, i) => [i === goal ? -1 : r.int(0, n - 1)]);
          },
          [[[-1]], [[1], [0]]],
        ),
      ],
      ["ttl", "int", whole(1, 6, 64)],
    ],
    "int",
    (next, ttl) => {
      let at = 0,
        left = ttl;
      while ((next[at]?.[0] ?? -1) >= 0) {
        at = next[at]?.[0] ?? 0;
        left -= 1;
        if (left === 0) break;
      }
      return at;
    },
    [
      "Follow the routers one by one.",
      "Take 1 off after each step.",
      "Without the TTL, a circle of routers would never end.",
    ],
    "Looking for circles: the TTL ends them by itself.",
  ),
  one<[number[], number[], number[]]>(
    "distance-vector",
    "A Neighbour Tells Its Distances",
    "hard",
    6,
    ["routing", "distance vector"],
    "`mine[i]` is my best distance to network i (999 means unknown). A neighbour sends its own distances in `theirs`, and `link[0]` is the cost of the way to it. `link[1]` is 1 if I use this neighbour at the moment for every network, else 0. Return my new distances: through the neighbour it's theirs + cost, at most 999. If I use this neighbour, I must take its value even when it's worse; otherwise I take the smaller one.",
    [
      [
        "mine",
        "int[]",
        made(
          "1 to 200 numbers from 0 to 999",
          (r: Rng, big: boolean) =>
            r.many(big ? 150 : 5, () => (r.next() < 0.2 ? 999 : r.int(0, 40))),
          [[0]],
        ),
      ],
      [
        "theirs",
        "int[]",
        made(
          "as many numbers from 0 to 999",
          (r: Rng, big: boolean) =>
            r.many(big ? 150 : 5, () => (r.next() < 0.2 ? 999 : r.int(0, 40))),
          [[0]],
        ),
      ],
      [
        "link",
        "int[]",
        made(
          "two numbers: a cost from 1 to 20, and 0 or 1",
          (r: Rng) => [r.int(1, 20), r.int(0, 1)],
          [[1, 0]],
        ),
      ],
    ],
    "int[]",
    (m, t, [cost = 1, uses = 0]) =>
      m.map((v, i) => {
        const via = Math.min(999, (t[i] ?? 999) + cost);
        return uses ? via : Math.min(v, via);
      }),
    [
      "Through the neighbour: its distance plus the way to it.",
      "Bad news from the router I use must be believed.",
      "Cap at 999: unknown plus something is still unknown.",
    ],
    "Always taking the smaller one: then a broken way is never noticed.",
    { fit: ([m, t, l]) => [m, m.map((_, i) => t[i] ?? 999), l] },
  ),
  one<[number[][]]>(
    "root-bridge",
    "One Way to Every Switch",
    "hard",
    2,
    ["spanning tree", "graph"],
    "Switches 0 to n - 1 are joined by the cables `[a, b, cost]` in `cables`; n - 1 is the largest number that occurs. To avoid circles, only cables on the cheapest ways to switch 0 stay on. Return the cost of the cheapest way from each switch to switch 0, or -1 where there's none.",
    [
      [
        "cables",
        "int[][]",
        made(
          "1 to 400 cables, costs from 1 to 100",
          (r: Rng, big: boolean) => {
            const n = big ? 80 : r.int(4, 5);
            return r.many(big ? 300 : n + r.int(0, 2), () => {
              const a = r.int(0, n - 1);
              return [a, (a + r.int(1, n - 1)) % n, r.int(1, big ? 100 : 19)];
            });
          },
          [[[0, 1, 4]]],
        ),
      ],
    ],
    "int[]",
    (cables) => {
      const n = Math.max(...cables.flatMap(([a = 0, b = 0]) => [a, b])) + 1;
      const d = Array.from({ length: n }, (_, i) => (i ? Infinity : 0));
      for (let k = 0; k < n; k += 1)
        for (const [a = 0, b = 0, w = 0] of cables) {
          d[a] = Math.min(d[a] ?? Infinity, (d[b] ?? Infinity) + w);
          d[b] = Math.min(d[b] ?? Infinity, (d[a] ?? Infinity) + w);
        }
      return d.map((v) => (v === Infinity ? -1 : v));
    },
    [
      "It's a shortest path problem from switch 0.",
      "Dijkstra, or relax all cables n times.",
      "Real switches do it by telling each other their best way.",
    ],
    "Adding up the cheapest cables instead of the cheapest ways.",
  ),
  one<[string]>(
    "url",
    "Take a URL Apart",
    "medium",
    6,
    ["HTTP", "parsing"],
    '`url` is such as "https://shop.in:8443/items?id=7". Return `[scheme, host, port, path]`. Without a port it\'s 80 for http and 443 for https. The path begins with a slash, is "/" if there\'s none, and never holds the part from the question mark on.',
    [
      [
        "url",
        "string",
        made(
          "1 to 200 characters",
          (r: Rng) =>
            `${r.pick(["http", "https"])}://${r.pick(["shop.in", "api.bank.com", "localhost"])}${r.pick(["", ":8080", ":3000"])}${r.pick(["", "/", "/items", "/a/b"])}${r.pick(["", "?id=7", "?q=a/b"])}`,
          ["http://a.in", "https://a.in?x=1"],
        ),
      ],
    ],
    "string[]",
    (u) => {
      const [, s = "", host = "", port, path = ""] =
        /^(https?):\/\/([^/:?]+)(?::(\d+))?([^?]*)/.exec(u) ?? [];
      return [s, host, port ?? (s === "https" ? "443" : "80"), path || "/"];
    },
    [
      "Cut off the scheme at ://.",
      "The host ends at the first : / or ?.",
      "Cut at the question mark before you look for slashes.",
    ],
    "Finding a slash or a colon that belongs to the part after the question mark.",
  ),
  one<[string[]]>(
    "handshake",
    "Is It Open?",
    "easy",
    5,
    ["TCP", "handshake"],
    '`flags` are the flags of the packets between a client and a server, in order, such as "SYN", "SYN-ACK", "ACK", "FIN", "RST". A connection opens when SYN, SYN-ACK and ACK follow each other directly. "RST" or "FIN" closes it (or ends the opening). Other packets in the middle of the opening break it off, but a SYN begins a new one. Return true if the connection is open at the end.',
    [
      [
        "flags",
        "string[]",
        made(
          "1 to 200 texts",
          (r: Rng, big: boolean) =>
            (r.next() < 0.6 ? ["SYN", "SYN-ACK", "ACK"] : []).concat(
              r.many(big ? 100 : r.int(1, 3), () =>
                r.pick(["SYN", "SYN-ACK", "ACK", "ACK", "FIN", "RST"]),
              ),
            ),
          [["SYN"], ["SYN", "SYN-ACK", "ACK"], ["SYN", "SYN", "SYN-ACK", "ACK"]],
        ),
      ],
    ],
    "bool",
    (l) => {
      let s = 0;
      for (const f of l) {
        if (s === 3) {
          if (f === "FIN" || f === "RST") s = 0;
        } else if (f === "SYN") s = 1;
        else if (s === 1 && f === "SYN-ACK") s = 2;
        else if (s === 2 && f === "ACK") s = 3;
        else s = 0;
      }
      return s === 3;
    },
    [
      "Four states: closed, SYN seen, SYN-ACK seen, open.",
      "Move from state to state with each packet.",
      "While it's open, only FIN and RST matter.",
    ],
    "Counting the three packets anywhere in the list.",
  ),
];

export const CN_FAMILIES: Family[] = [
  family("cn", "Addresses and subnets", addresses),
  family("cn", "Finding and repairing errors", errors),
  family("cn", "Windows, delays and TCP", windows),
  family("cn", "Switches, routers and caches", devices),
];
