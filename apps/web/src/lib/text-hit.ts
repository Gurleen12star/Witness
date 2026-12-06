export type CaretDocument = Document & {
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
};

/**
 * Whether the point sits on visible text. Uses the browser's own caret hit-testing, then checks
 * the text's boxes, so it is true over the letters themselves and false in the gaps around them.
 */
export function isOverText(x: number, y: number, doc: CaretDocument = document): boolean {
  const node =
    doc.caretPositionFromPoint?.(x, y)?.offsetNode ??
    doc.caretRangeFromPoint?.(x, y)?.startContainer ??
    null;
  if (!node || node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) return false;
  const range = doc.createRange();
  range.selectNodeContents(node);
  for (const rect of range.getClientRects()) {
    if (x >= rect.left - 2 && x <= rect.right + 2 && y >= rect.top - 2 && y <= rect.bottom + 2) {
      return true;
    }
  }
  return false;
}
