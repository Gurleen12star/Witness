import { describe, expect, it } from "vitest";
import { readZip, ZipError } from "./zip";

/** A tiny zip with one stored and one deflated file, inside a top folder. */
async function deflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new ReadableStream<BufferSource>({
    start(controller) {
      controller.enqueue(data as BufferSource);
      controller.close();
    },
  }).pipeThrough(new CompressionStream("deflate-raw"));
  const reader = stream.getReader();
  const parts: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
  }
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

async function makeZip(
  entries: { name: string; text: string; deflate: boolean }[],
): Promise<ArrayBuffer> {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const raw = encoder.encode(entry.text);
    const data = entry.deflate ? await deflateRaw(raw) : raw;
    const local = new Uint8Array(30 + name.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(8, entry.deflate ? 8 : 0, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(10, entry.deflate ? 8 : 0, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, raw.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  const all = new Uint8Array(offset + centralSize + 22);
  let at = 0;
  for (const part of [...locals, ...centrals, end]) {
    all.set(part, at);
    at += part.length;
  }
  return all.buffer;
}

describe("readZip", () => {
  it("reads stored and deflated text files and drops the top folder", async () => {
    const files = await readZip(
      await makeZip([
        { name: "app/README.md", text: "# App", deflate: false },
        { name: "app/src/index.js", text: "console.log('hi');".repeat(20), deflate: true },
        { name: "app/node_modules/x/index.js", text: "skip", deflate: false },
        { name: "app/logo.png", text: "binary", deflate: false },
      ]),
    );
    expect(Object.keys(files).sort()).toEqual(["README.md", "src/index.js"]);
    expect(files["src/index.js"]).toContain("console.log('hi');");
  });
  it("refuses a file that isn't a zip", async () => {
    await expect(readZip(new TextEncoder().encode("hello").buffer)).rejects.toBeInstanceOf(
      ZipError,
    );
  });
});
