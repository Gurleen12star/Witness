import { MAX_SYLLABUS_LENGTH } from "@witness/shared";

/** The most a syllabus file may weigh: a long PDF is a few hundred KB of text. */
export const MAX_DOCUMENT_BYTES = 8 * 1024 * 1024;

export class DocumentError extends Error {}

/**
 * The text of a syllabus the student chose: a PDF (read page by page, keeping its lines), or a
 * plain text or Markdown file. Everything happens in the browser; the file is never uploaded.
 */
export async function readDocument(file: File): Promise<string> {
  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new DocumentError("That file is over 8 MB. Choose a smaller one, or paste the text.");
  }
  const name = file.name.toLowerCase();
  const isPdf = file.type === "application/pdf" || name.endsWith(".pdf");
  let text: string;
  if (isPdf) {
    text = await readPdf(file);
  } else if (/\.(txt|md|markdown|csv)$/.test(name) || file.type.startsWith("text/")) {
    text = await file.text();
  } else {
    throw new DocumentError("Choose a PDF or a text file, or paste the syllabus below.");
  }
  text = text.split(String.fromCharCode(0)).join("").trim();
  if (!text) {
    throw new DocumentError(
      "No text was found in that file. If it's a scanned PDF, paste the syllabus instead.",
    );
  }
  return text.slice(0, MAX_SYLLABUS_LENGTH);
}

async function readPdf(file: File): Promise<string> {
  const [pdfjs, worker] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  } catch {
    throw new DocumentError("That PDF couldn't be read. Try another copy, or paste the text.");
  }
  const pages: string[] = [];
  let length = 0;
  for (let number = 1; number <= pdf.numPages && length < MAX_SYLLABUS_LENGTH; number += 1) {
    const page = await pdf.getPage(number);
    const content = await page.getTextContent();
    // Items on the same line share a y position; a change of y starts a new line.
    let lastY: number | null = null;
    let line = "";
    const lines: string[] = [];
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = Math.round(item.transform[5] as number);
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        lines.push(line);
        line = "";
      }
      line += item.str;
      if (item.hasEOL) {
        lines.push(line);
        line = "";
      }
      lastY = y;
    }
    if (line) lines.push(line);
    const text = lines
      .map((entry) => entry.trim())
      .filter(Boolean)
      .join("\n");
    pages.push(text);
    length += text.length;
  }
  await pdf.destroy();
  return pages.join("\n");
}
