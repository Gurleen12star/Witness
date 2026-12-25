import type { Board, BoardKind, BoardNode } from "@witness/shared";

/** One step of a drawing that runs: what moves along which arrow, and what the box it reaches does. */
export type FlowStep = {
  edge: string;
  from: string;
  to: string;
  /** Against the arrow: an answer on its way back. */
  back: boolean;
  text: string;
  /** What this kind of part is there for, or what to watch out for. */
  why: string;
};
export type FlowRun = {
  steps: FlowStep[];
  /** Boxes nothing ever reached. */
  missed: string[];
  /** Boxes everything has to pass: if one stops, all stops. */
  single: string[];
  /** What the run ends with. */
  end: string;
};

/** Parts by the words people write into them, the telling ones first. */
const PARTS: [test: RegExp, does: string, why: string][] = [
  [
    /load ?balanc|reverse proxy|\blb\b/i,
    "It picks a server that has time and passes the request on.",
    "With one balancer in front, servers can come and go. It needs a twin of its own, or it's the weak point.",
  ],
  [
    /api ?gateway|gateway/i,
    "It checks who's asking and sends the request to the right service.",
    "One door for login, limits and logs, so no service has to do them again.",
  ],
  [
    /cdn|edge/i,
    "It answers with a copy from a place near the user, if it has one.",
    "Pictures and files don't travel round the world. Old copies must expire.",
  ],
  [
    /rate|limit|throttl/i,
    "It counts requests and turns away whoever asks too often.",
    "Protects everything behind it. Decide what the refused user sees.",
  ],
  [
    /cache|redis|memcache/i,
    "It looks for a ready answer in memory. Found: done in a millisecond. Not found: ask further.",
    "Takes the load off the database. The question is always how old an answer may be.",
  ],
  [
    /queue|kafka|rabbit|stream|topic|pub ?\/?sub|broker/i,
    "It keeps the message safe until somebody has time for it.",
    "The user doesn't wait for slow work. A message may come twice, so the work must bear that.",
  ],
  [
    /worker|consumer|cron|job|scheduler/i,
    "It takes one piece of work after another and does it in the background.",
    "More workers clear a backlog faster. Failed work goes back or to a list for a person.",
  ],
  [
    /replica|read ?only|follower|secondary/i,
    "It answers reading requests from its copy of the data.",
    "Reading grows with replicas. A copy may be a moment behind.",
  ],
  [
    /shard|partition/i,
    "It holds its part of the data, chosen by the key.",
    "Writing grows with shards. Choose a key that spreads evenly.",
  ],
  [
    /search|elastic|index/i,
    "It finds matching entries in its index.",
    "Quick for words, but it's a copy: the database stays the truth.",
  ],
  [
    /database|\bdb\b|sql|postgres|mongo|dynamo|cassandra|table/i,
    "It reads or writes the rows and confirms.",
    "What's written here must survive a crash. Usually the first part to get slow.",
  ],
  [
    /blob|s3|object stor|bucket|file stor|images?|videos?/i,
    "It stores or gives back the large file.",
    "Files don't belong into a database. Keep only their address there.",
  ],
  [
    /auth|login|identity|token|session/i,
    "It checks who this is and gives a token.",
    "Every later request carries the token, so the password travels once.",
  ],
  [
    /payment|bank|upi|stripe|razorpay/i,
    "It asks for the money and answers yes, no, or not at all.",
    "The third answer is the hard one: wait, ask again with the same key, never charge twice.",
  ],
  [
    /notif|email|sms|push|mail/i,
    "It sends the message to the user.",
    "Do it after the answer, not before: a slow mail server shouldn't hold up an order.",
  ],
  [
    /log|monitor|metric|alert|trace|analytics/i,
    "It writes down what happened.",
    "Nobody sees this until something breaks. Then it's the only thing that helps.",
  ],
  [
    /dns/i,
    "It turns the name into an address.",
    "The first step of every visit, and cached everywhere.",
  ],
  [
    /websocket|socket|realtime|real-time/i,
    "It keeps a line open and sends at once when something is new.",
    "Servers must know who's connected where when there are several.",
  ],
  [
    /server|service|api|backend|app|function|lambda|controller|route/i,
    "It checks the input and works out the answer.",
    "Keep no state in here, and you can run as many as you like.",
  ],
  [
    /browser|mobile|phone|client|page|frontend|website/i,
    "It shows the page and sends what the user does.",
    "Never trust what comes from here: check it again on the server.",
  ],
];
const KIND: Record<BoardKind, [does: string, why: string]> = {
  user: [
    "The user sees the answer.",
    "Everything else exists for this moment. How long did it take?",
  ],
  app: [
    "Your code runs: it takes what came and works out the next step.",
    "What does it do when the input is wrong?",
  ],
  model: [
    "The model reads the input and predicts.",
    "It can be wrong and sound sure. What checks its answer?",
  ],
  tool: ["The call goes out and an answer comes back.", "Set a time limit: what if nothing comes?"],
  memory: ["It's kept here for later steps.", "Who may read it, and when is it forgotten?"],
  data: ["The data is read or written.", "What is the key, and what is asked most often?"],
  check: ["The rule is tested: only what passes goes on.", "What happens to what doesn't pass?"],
  human: [
    "A person looks at it and decides.",
    "How long may that take, and what if nobody is there?",
  ],
  note: [
    "A note for you; nothing runs here.",
    "Notes explain why. That's what an interviewer asks.",
  ],
  shape: [
    "The step is done and the flow goes on.",
    "Name it, so that others know what it stands for.",
  ],
};

export const partMeaning = (node: BoardNode): [does: string, why: string] => {
  const named = node.kind === "user" ? undefined : PARTS.find(([test]) => test.test(node.text));
  return named ? [named[1], named[2]] : KIND[node.kind];
};
type Label = (kind: BoardKind) => string;
/** What a box is called: its own name, or what kind of box it is until it has one. */
export const boxName = (node: BoardNode | undefined, labelOf?: Label): string =>
  node?.text.trim().split("\n")[0]?.slice(0, 48) ||
  (node && labelOf ? labelOf(node.kind) : "a box without a name");

/** Which boxes a request can reach from where it starts. */
function reachable(board: Board, starts: readonly string[], without?: string): Set<string> {
  const seen = new Set<string>(starts.filter((id) => id !== without));
  const queue = [...seen];
  while (queue.length) {
    const at = queue.shift();
    for (const edge of board.edges) {
      const next =
        edge.from === at
          ? edge.to
          : edge.head === "both" || edge.head === "none"
            ? edge.to === at
              ? edge.from
              : null
            : null;
      if (next && next !== without && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

/** Where a run begins: with the people, or with the boxes no arrow leads to. */
export function startsOf(board: Board): string[] {
  const real = board.nodes.filter((node) => node.kind !== "note");
  const people = real.filter((node) => node.kind === "user").map((node) => node.id);
  if (people.length) return people;
  const led = new Set(board.edges.map((edge) => edge.to));
  const free = real.filter(
    (node) => !led.has(node.id) && board.edges.some((edge) => edge.from === node.id),
  );
  return (free.length ? free : real.slice(0, 1)).map((node) => node.id);
}

/**
 * Runs a drawing: a request starts at the user and follows the arrows, box by box. With a box
 * switched off, the run shows where it stops.
 */
export function runBoard(board: Board, off: string | null = null, labelOf?: Label): FlowRun {
  const nameOf = (node: BoardNode | undefined) => boxName(node, labelOf);
  const nodes = new Map(board.nodes.map((node) => [node.id, node]));
  const starts = startsOf(board);
  const steps: FlowStep[] = [];
  const used = new Set<string>();
  const visit = (id: string, depth: number) => {
    if (depth > 40) return;
    for (const edge of board.edges) {
      const ways = edge.head === "both" || edge.head === "none";
      const forward = edge.from === id;
      if (!forward && !(ways && edge.to === id)) continue;
      if (used.has(edge.id)) continue;
      const toId = forward ? edge.to : edge.from;
      const [from, to] = [nodes.get(id), nodes.get(toId)];
      if (!from || !to || to.kind === "note" || from.kind === "note") continue;
      used.add(edge.id);
      const [does, why] = partMeaning(to);
      const label = edge.label?.trim();
      if (toId === off) {
        steps.push({
          edge: edge.id,
          from: id,
          to: toId,
          back: !forward,
          text: `${nameOf(from)} calls ${nameOf(to)}, and nothing answers: it's switched off.`,
          why: `What should ${nameOf(from)} do now: try again, use an older answer, or tell the user plainly?`,
        });
        continue;
      }
      steps.push({
        edge: edge.id,
        from: id,
        to: toId,
        back: !forward,
        text: `${nameOf(from)} → ${nameOf(to)}${label ? ` (${label})` : ""}. ${does}`,
        why,
      });
      visit(toId, depth + 1);
      if (edge.head === "both")
        steps.push({
          edge: edge.id,
          from: toId,
          to: id,
          back: forward,
          text: `${nameOf(to)} → ${nameOf(from)}. The answer goes back.`,
          why: "Two arrows, one line: a request and its answer. Count both when you add up the time.",
        });
    }
  };
  starts.filter((id) => id !== off).forEach((id) => visit(id, 0));

  const reached = reachable(board, starts);
  const real = board.nodes.filter((node) => node.kind !== "note" && node.id !== off);
  const missed = real.filter((node) => !reached.has(node.id)).map((node) => nameOf(node));
  // A box is a single point when switching it off cuts away something that others need.
  const single = real
    .filter((node) => !starts.includes(node.id) && reached.has(node.id))
    .filter(
      (node) =>
        reached.size - 1 - reachable(board, starts, node.id).size >=
        Math.max(1, Math.floor((reached.size - 1) / 2)),
    )
    .map(nameOf);
  const last = steps[steps.length - 1];
  const end =
    steps.length === 0
      ? "Nothing moves yet. Join the boxes with arrows, beginning at the person who asks."
      : off
        ? `Without ${nameOf(nodes.get(off))}, ${String(reached.size - reachable(board, starts, off).size - 1)} other parts can't be reached.`
        : `The request has been everywhere it can go, ${String(steps.length)} steps in all${last ? `, and ended at ${nameOf(nodes.get(last.to))}` : ""}.`;
  return { steps, missed, single, end };
}
