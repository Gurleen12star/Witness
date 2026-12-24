/**
 * Data files (PostgreSQL's, Python's, the text reader's) from Witness's own site. Some hosts serve
 * no raw data files at all, only pages, scripts and pictures. A build for such a host is made with
 * VITE_TEXT_ASSETS=true, and `scripts/text-assets.mjs` then writes each file as text (`name.json`,
 * one base64 string) beside where it would be. Everywhere else the file itself is fetched.
 */
const AS_TEXT = import.meta.env.VITE_TEXT_ASSETS === "true";

/** The files a host may refuse; scripts and WebAssembly are always served as they are. */
const RAW = /\.(data|gz)$/;

function decode(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Fetches a data file. Fails when it isn't there, also when a page is sent in its place. */
export async function fetchData(
  url: string | URL,
  get: typeof fetch = fetch,
): Promise<Uint8Array<ArrayBuffer>> {
  const asText = AS_TEXT && RAW.test(String(url));
  const response = await get(asText ? `${String(url)}.json` : url);
  if (!response.ok || response.headers.get("content-type")?.startsWith("text/html"))
    throw new Error(`${String(url)}: ${response.status}`);
  return asText
    ? decode((await response.json()) as string)
    : new Uint8Array(await response.arrayBuffer());
}

/**
 * For a library that fetches its data file itself, inside a worker: its requests for `.data`
 * files go through `fetchData`. Does nothing in a usual build.
 */
export function serveDataFiles(scope: { fetch: typeof fetch }): void {
  if (!AS_TEXT) return;
  const real = scope.fetch.bind(scope);
  scope.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    return /\.data$/.test(url) ? new Response(await fetchData(url, real)) : real(input, init);
  };
}

/** Whether data files come as text in this build. */
export const dataAsText = AS_TEXT;
