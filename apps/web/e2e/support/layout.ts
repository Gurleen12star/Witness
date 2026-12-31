import type { Page } from "@playwright/test";

/** One layout problem: what's wrong, where, and the words involved. */
export type LayoutProblem = { kind: string; where: string; text: string; detail: string };

/**
 * Checks every piece of visible text on the page as it's drawn right now (transforms and
 * animations included):
 *
 * - `outside`: text past the inner edge of the nearest box around it (an ancestor with a border
 *   on both sides, or one that clips its overflow)
 * - `overlap`: two pieces of text drawn over each other
 * - `clipped`: text cut off by a box that hides its overflow
 * - `sideways`: anything making the page scroll sideways
 *
 * Text inside SVG drawings is checked by the drawing's own tests, and screen-reader-only text is
 * skipped, as is text in the code editor and the flowchart canvas, which scroll and zoom by design.
 */
export function findLayoutProblems(page: Page, scope = "body"): Promise<LayoutProblem[]> {
  return page.evaluate((scopeSelector) => {
    const problems: { kind: string; where: string; text: string; detail: string }[] = [];
    const root = document.querySelector(scopeSelector) ?? document.body;
    const TOLERANCE = 1;

    const describe = (element: Element) => {
      const parts: string[] = [];
      for (
        let node: Element | null = element;
        node && parts.length < 3;
        node = node.parentElement
      ) {
        const id = node.id ? `#${node.id}` : "";
        const name = node.getAttribute("aria-label") ?? node.getAttribute("data-step") ?? "";
        parts.unshift(`${node.tagName.toLowerCase()}${id}${name ? `[${name.slice(0, 24)}]` : ""}`);
      }
      return parts.join(" > ");
    };

    const shown = (element: Element) => {
      if (element.closest(".sr-only, [hidden], svg, noscript, template")) return false;
      // The code editor and the flowchart canvas draw, scroll and zoom their own contents.
      if (element.closest(".monaco-editor, .react-flow, [data-editor=plain]")) return false;
      // A closed disclosure's answer isn't drawn; its question (the summary) is.
      const closed = element.closest("details:not([open])");
      if (closed && !element.closest("summary")) return false;
      for (let node: Element | null = element; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === "none" || style.visibility === "hidden") return false;
        if (Number(style.opacity) === 0) return false;
        // For screen readers only from some width on: one pixel, cut off.
        if (style.position === "absolute" && node.clientWidth <= 1 && node.clientHeight <= 1)
          return false;
      }
      return true;
    };

    const isBox = (element: Element) => {
      const style = getComputedStyle(element);
      const bordered = (side: "left" | "right") =>
        parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0 &&
        style.getPropertyValue(`border-${side}-style`) !== "none";
      const clips = style.overflowX !== "visible" || style.overflowY !== "visible";
      return (bordered("left") && bordered("right")) || clips;
    };

    const innerEdges = (element: Element) => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        left: box.left + parseFloat(style.borderLeftWidth),
        right: box.right - parseFloat(style.borderRightWidth),
        top: box.top + parseFloat(style.borderTopWidth),
        bottom: box.bottom - parseFloat(style.borderBottomWidth),
      };
    };

    // While a modal is open (the course map, a tour stop), the page behind it is inert and
    // covered: only the modal counts.
    const modals = Array.from(document.querySelectorAll("dialog, [aria-modal='true']")).filter(
      (element) => element.matches(":modal") || element.getAttribute("aria-modal") === "true",
    );
    const inScope = (element: Element) =>
      modals.length === 0 || modals.some((modal) => modal.contains(element));

    // The part of a rectangle that's actually visible: boxes that scroll or clip hide the rest.
    const visiblePart = (element: Element, rect: DOMRect): DOMRect | null => {
      let { left, top, right, bottom } = rect;
      for (
        let node = element.parentElement;
        node && node !== document.documentElement;
        node = node.parentElement
      ) {
        const style = getComputedStyle(node);
        if (style.overflowX === "visible" && style.overflowY === "visible") continue;
        const edges = innerEdges(node);
        left = Math.max(left, edges.left);
        right = Math.min(right, edges.right);
        top = Math.max(top, edges.top);
        bottom = Math.min(bottom, edges.bottom);
        if (right - left < 1 || bottom - top < 1) return null;
      }
      return new DOMRect(left, top, right - left, bottom - top);
    };

    type Piece = { node: Text; element: Element; rect: DOMRect; seen: DOMRect; text: string };
    const pieces: Piece[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (
      let node = walker.nextNode() as Text | null;
      node;
      node = walker.nextNode() as Text | null
    ) {
      const text = node.textContent?.trim() ?? "";
      const element = node.parentElement;
      if (!text || !element || !shown(element) || !inScope(element)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      // A line's box is the font's full height, taller than the line itself when lines are set
      // tight; the letters sit within the line height, so that's the part that counts.
      const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
      for (const box of Array.from(range.getClientRects())) {
        if (box.width < 1 || box.height < 1) continue;
        const trim =
          Number.isFinite(lineHeight) && lineHeight < box.height
            ? (box.height - lineHeight) / 2
            : 0;
        const rect = new DOMRect(box.left, box.top + trim, box.width, box.height - trim * 2);
        const seen = visiblePart(element, rect);
        if (seen) pieces.push({ node, element, rect, seen, text });
      }
    }

    // Text outside its box.
    for (const piece of pieces) {
      let box: Element | null = piece.element.parentElement;
      // The text's own element counts as its box too (a bordered button or badge).
      if (isBox(piece.element)) box = piece.element;
      while (box && box !== document.body && !isBox(box)) box = box.parentElement;
      if (!box || box === document.body) continue;
      // A box that scrolls (a code editor) shows the rest when scrolled: nothing is lost.
      const overflow = getComputedStyle(box);
      if (/auto|scroll/.test(overflow.overflowX + overflow.overflowY)) continue;
      // Text cut short with an ellipsis is shortened on purpose, and says so.
      if (overflow.textOverflow === "ellipsis") continue;
      const edges = innerEdges(box);
      const { rect } = piece;
      const past = {
        left: edges.left - rect.left,
        right: rect.right - edges.right,
        top: edges.top - rect.top,
        bottom: rect.bottom - edges.bottom,
      };
      const worst = Object.entries(past).filter(([, by]) => by > TOLERANCE);
      if (worst.length > 0) {
        problems.push({
          kind: "outside",
          where: describe(piece.element),
          text: piece.text.slice(0, 60),
          detail: `past the ${worst.map(([side, by]) => `${side} by ${by.toFixed(1)}px`).join(", ")} of ${describe(box)}`,
        });
      }
    }

    // Text drawn over other text. A copy drawn exactly over its original (the orange hover
    // layer of headings) is the design, not a clash.
    for (let i = 0; i < pieces.length; i += 1) {
      const a = pieces[i];
      if (!a) continue;
      for (let j = i + 1; j < pieces.length; j += 1) {
        const b = pieces[j];
        if (!b || a.node === b.node) continue;
        const width = Math.min(a.seen.right, b.seen.right) - Math.max(a.seen.left, b.seen.left);
        const height = Math.min(a.seen.bottom, b.seen.bottom) - Math.max(a.seen.top, b.seen.top);
        if (width <= 1 || height <= 1) continue;
        const area = width * height;
        const smaller = Math.min(a.rect.width * a.rect.height, b.rect.width * b.rect.height);
        // Line boxes of neighbouring lines touch by a pixel or two; glyphs don't.
        if (area < 6 || area < smaller * 0.15) continue;
        const copy =
          a.text === b.text &&
          Math.abs(a.rect.left - b.rect.left) < 2 &&
          Math.abs(a.rect.top - b.rect.top) < 2;
        if (copy) continue;
        if (a.element.closest(".spotlight-copy") || b.element.closest(".spotlight-copy")) continue;
        problems.push({
          kind: "overlap",
          where: describe(a.element),
          text: `${a.text.slice(0, 30)} / ${b.text.slice(0, 30)}`,
          detail: `${width.toFixed(1)}x${height.toFixed(1)}px over ${describe(b.element)}`,
        });
      }
    }

    // Text cut off by a box that hides its overflow.
    for (const element of Array.from(root.querySelectorAll<HTMLElement>("*"))) {
      if (!shown(element) || element.closest("svg") || !inScope(element)) continue;
      const style = getComputedStyle(element);
      const hidesX = style.overflowX === "hidden" || style.overflowX === "clip";
      if (!hidesX || !element.textContent?.trim()) continue;
      if (element.scrollWidth > element.clientWidth + 1 && style.textOverflow !== "ellipsis") {
        problems.push({
          kind: "clipped",
          where: describe(element),
          text: element.textContent.trim().slice(0, 60),
          detail: `content ${element.scrollWidth}px in ${element.clientWidth}px`,
        });
      }
    }

    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > width + 1) {
      problems.push({
        kind: "sideways",
        where: "page",
        text: "",
        detail: `scrolls to ${document.documentElement.scrollWidth}px in ${width}px`,
      });
    }

    // One report per problem, however many lines of text it touches.
    const seen = new Set<string>();
    return problems.filter((problem) => {
      const key = `${problem.kind}|${problem.where}|${problem.text}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, scope);
}

/** The widths to check: every common phone, tablet, laptop and desktop, and the in-betweens. */
export const WIDTHS = [
  320, 360, 375, 390, 414, 430, 480, 540, 600, 640, 700, 768, 820, 900, 1024, 1180, 1280, 1366,
  1440, 1536, 1920,
] as const;
