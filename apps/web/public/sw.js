/*
 * Witness without internet. Pages and their code are kept as they're opened, and a whole course
 * when a student saves it, so reading goes on in a bus or when the hostel's network is down.
 *
 * - Pages: from the network, and from here when it doesn't answer.
 * - Files in /assets/ carry a hash in their name and never change: from here first.
 * - What the account's API answers to a plain GET: from the network, and the last answer when
 *   there is no connection. The page deletes those answers at log-out.
 * Nothing that changes anything (POST, PUT) is ever answered from here.
 */
const FILES = "witness-files-1";
const PAGES = "witness-pages-1";
const ANSWERS = "witness-answers";
const MOST_FILES = 900;
const MOST_ANSWERS = 600;
const SLOW_MS = 6000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.add(new Request("/offline.html", { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("witness-") && ![FILES, PAGES, ANSWERS].includes(name))
          await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

/** Keeps the newest `most` entries: a cache gives its keys in the order they were put in. */
async function trim(name, most) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - most))) await cache.delete(key);
}
async function keep(name, key, response, most) {
  try {
    const cache = await caches.open(name);
    await cache.delete(key);
    await cache.put(key, response);
    if (most && Math.random() < 0.05) await trim(name, most);
  } catch {
    // The phone is full. Witness works on without a copy.
  }
}

async function file(event) {
  const held = await caches.match(event.request, { cacheName: FILES, ignoreVary: true });
  if (held) return held;
  const response = await fetch(event.request);
  if (response.ok && response.type === "basic")
    event.waitUntil(keep(FILES, event.request, response.clone(), MOST_FILES));
  return response;
}

/** The network's answer, or the kept one when the network fails or takes too long. */
async function fresh(event, name, key, most) {
  const held = () => caches.match(key, { cacheName: name, ignoreVary: true });
  const network = fetch(event.request).then((response) => {
    if (response.ok && !response.redirected)
      event.waitUntil(keep(name, key, response.clone(), most));
    return response;
  });
  event.waitUntil(network.catch(() => undefined));
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW_MS)).then(held);
  try {
    return (await Promise.race([network, slow])) ?? (await network);
  } catch (error) {
    const copy = await held();
    if (copy) return copy;
    throw error;
  }
}

const ANSWERED = /\/(?:learn|me|campus|hindi)\/|\/auth\/session$/;
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  const here = url.origin === self.location.origin;
  if (request.mode === "navigate") {
    if (!here) return;
    // One page serves every address under it, so the query isn't part of its name.
    const key = url.origin + url.pathname.replace(/index\.html$/, "");
    event.respondWith(
      fresh(event, PAGES, key).catch(() =>
        caches.match("/offline.html", { cacheName: PAGES, ignoreVary: true }),
      ),
    );
  } else if (here && /^\/(?:assets|python\/|engines\/|runner\/)/.test(url.pathname)) {
    event.respondWith(file(event));
  } else if (!here || url.pathname.startsWith("/api/")) {
    if (request.destination === "" && ANSWERED.test(url.pathname))
      event.respondWith(fresh(event, ANSWERS, request.url, MOST_ANSWERS));
  }
});

/** Downloads the pages and their code ahead, when a student saves a course. */
self.addEventListener("message", (event) => {
  if (event.data !== "keep-app") return;
  const port = event.ports[0];
  event.waitUntil(
    (async () => {
      try {
        const list = await (await fetch("/offline.json", { cache: "no-cache" })).json();
        const pages = await caches.open(PAGES);
        for (const page of list.pages) await pages.add(page);
        const files = await caches.open(FILES);
        const missing = [];
        for (const name of list.files)
          if (!(await files.match(name, { ignoreVary: true }))) missing.push(name);
        for (let i = 0; i < missing.length; i += 6) {
          await Promise.all(missing.slice(i, i + 6).map((name) => files.add(name)));
          port?.postMessage({ share: Math.min(1, (i + 6) / missing.length) });
        }
        port?.postMessage({ done: true });
      } catch {
        port?.postMessage({ failed: true });
      }
    })(),
  );
});
