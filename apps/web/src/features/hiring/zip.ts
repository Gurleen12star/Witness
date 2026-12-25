/**
 * Reads the text files of a .zip in the browser, with nothing installed: the central directory
 * says where each file is; stored files are copied and deflated ones go through the browser's
 * own DecompressionStream. Binary files, big files and anything inside node_modules are skipped,
 * so a project upload stays small and never leaves the student's machine.
 */

export const MAX_ZIP_BYTES = 20 * 1024 * 1024;
const MAX_FILE_BYTES = 200 * 1024;
const MAX_FILES = 400;

const TEXT =
  /\.(js|jsx|ts|tsx|mjs|cjs|json|md|txt|html?|css|scss|py|ipynb|java|kt|c|h|cc|cpp|hpp|go|cs|php|rb|r|sql|yml|yaml|env\.example|toml|xml|vue|svelte|prisma|graphql|sh)$|(^|\/)dockerfile$/i;
const SKIP =
  /(^|\/)(node_modules|\.git|dist|build|\.next|coverage|__pycache__|venv|\.venv|target|out|\.idea|\.vscode|__MACOSX|vendor)\//;

export class ZipError extends Error {}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const source = new ReadableStream<BufferSource>({
    start(controller) {
      controller.enqueue(data as BufferSource);
      controller.close();
    },
  });
  const reader = source.pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const parts: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    length += value.length;
    if (length > MAX_FILE_BYTES * 4) throw new ZipError("A file in that zip is too large.");
  }
  const out = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** Unzips the text files a test lets through, by their paths. */
export async function unzip(
  buffer: ArrayBuffer,
  wanted: (name: string) => boolean,
  most: { files: number; bytes: number } = { files: MAX_FILES, bytes: MAX_FILE_BYTES },
): Promise<Record<string, string>> {
  if (buffer.byteLength > MAX_ZIP_BYTES)
    throw new ZipError("That zip is over 20 MB. Leave out node_modules and build folders.");
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  // The end-of-central-directory record is in the last 64 KB.
  let end = -1;
  for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 65_557); at--) {
    if (view.getUint32(at, true) === 0x06054b50) {
      end = at;
      break;
    }
  }
  if (end < 0) throw new ZipError("That file isn't a zip, or it's damaged.");
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const decoder = new TextDecoder();
  const files: Record<string, string> = {};
  let kept = 0;
  for (let index = 0; index < count && at + 46 <= bytes.length; index++) {
    if (view.getUint32(at, true) !== 0x02014b50)
      throw new ZipError("That zip's directory is damaged.");
    const method = view.getUint16(at + 10, true);
    const compressed = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength)).replace(/\\/g, "/");
    at += 46 + nameLength + extraLength + commentLength;
    if (name.endsWith("/") || !wanted(name) || size > most.bytes) continue;
    if (name.includes("..") || name.startsWith("/")) continue;
    if (kept >= most.files) break;
    const localName = view.getUint16(local + 26, true);
    const localExtra = view.getUint16(local + 28, true);
    const start = local + 30 + localName + localExtra;
    const raw = bytes.subarray(start, start + compressed);
    let content: Uint8Array;
    if (method === 0) content = raw;
    else if (method === 8) content = await inflate(raw);
    else continue;
    files[name] = decoder.decode(content);
    kept++;
  }
  return files;
}

/** The project's text files by path, with the zip's single top folder taken off if it has one. */
export async function readZip(buffer: ArrayBuffer): Promise<Record<string, string>> {
  const files = await unzip(buffer, (name) => !SKIP.test(name) && TEXT.test(name));
  // Most zips hold one folder named after the project: drop it from every path.
  const paths = Object.keys(files);
  const top = paths[0]?.split("/")[0];
  if (top && paths.length > 1 && paths.every((path) => path.startsWith(`${top}/`))) {
    return Object.fromEntries(paths.map((path) => [path.slice(top.length + 1), files[path] ?? ""]));
  }
  return files;
}
