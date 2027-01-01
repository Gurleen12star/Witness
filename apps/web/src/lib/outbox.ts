/**
 * What a student finished without internet, waiting to be sent: a lesson read, a draft, a note.
 * Only things that are safe to send late, and to send twice, go in here. They're sent in order
 * when the connection is back, or when Witness is opened next.
 */
const KEY = "witness-outbox";
export type Waiting = { path: string; method: string; body: string };

export function waiting(): Waiting[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter(
          (entry: Partial<Waiting> | null): entry is Waiting =>
            typeof entry?.path === "string" &&
            typeof entry.method === "string" &&
            typeof entry.body === "string",
        )
      : [];
  } catch {
    return [];
  }
}
function save(entries: Waiting[]) {
  if (entries.length) localStorage.setItem(KEY, JSON.stringify(entries));
  else localStorage.removeItem(KEY);
}

/** Keeps something to send later, in place of an older one for the same address. */
export function sendLater(entry: Waiting): boolean {
  try {
    save([...waiting().filter((old) => old.path !== entry.path), entry]);
    return true;
  } catch {
    return false;
  }
}

/** Takes one out once it's on the account, unless a newer one took its place meanwhile. */
const sent = (entry: Waiting) =>
  save(waiting().filter((old) => old.path !== entry.path || old.body !== entry.body));

let sending: Promise<number> | null = null;
/**
 * Sends everything that's waiting. `send` gives true when it arrived, false when the account
 * refused it for good, and throws when there's still no connection: then the rest keeps waiting.
 */
export function sendWaiting(send: (entry: Waiting) => Promise<boolean>): Promise<number> {
  return (sending ??= (async () => {
    let arrived = 0;
    try {
      for (const entry of waiting()) {
        if (await send(entry)) arrived++;
        sent(entry);
      }
    } catch {
      // Still no internet.
    } finally {
      sending = null;
    }
    return arrived;
  })());
}

/** The lessons among them, so that they show as read in the meantime. */
export const lessonsWaiting = () =>
  waiting().flatMap((entry) => {
    const id = /^learn\/lessons\/([^/]+)\/complete$/.exec(entry.path)?.[1];
    return id ? [decodeURIComponent(id)] : [];
  });
