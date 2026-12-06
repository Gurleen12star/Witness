import { drawFigure } from "./figures";
import { buildScene, sceneOpacity } from "./scene";

export type LineArtOptions = {
  /** Draw one still frame and never animate. */
  reducedMotion: boolean;
};

export type LineArtController = {
  refreshColors(): void;
  setReducedMotion(value: boolean): void;
  destroy(): void;
};

const MAX_DPR = 2;
const IDLE_FRAME_MS = 1000 / 30;
const ACTIVE_FRAME_MS = 1000 / 60;
const POINTER_ACTIVE_MS = 1200;
const BUDGET_MS = 9;

/**
 * Draws the line-art background into a fixed, full-viewport canvas.
 *
 * - Runs at 30 fps, rising to 60 fps while the pointer moves.
 * - Pauses while the tab is hidden.
 * - Lowers line density when frames take longer than the budget, and never raises it past what the
 *   screen size calls for.
 * - With reduced motion it draws a single frame and redraws only on resize, scroll or theme change.
 */
export function createLineArt(
  canvas: HTMLCanvasElement,
  options: LineArtOptions,
): LineArtController {
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) {
    return { refreshColors() {}, setReducedMotion() {}, destroy() {} };
  }
  const ctx = context;

  let reducedMotion = options.reducedMotion;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let color = "#ffffff";
  let strength = 0.9;
  let maxDensity = 1;
  let density = 1;
  let frameId = 0;
  let lastFrame = 0;
  let startedAt = performance.now();
  let pausedAt = 0;
  let slowFrames = 0;
  let pointerAt = -Infinity;
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  function readColors() {
    const styles = getComputedStyle(document.documentElement);
    color = styles.getPropertyValue("--art-line").trim() || styles.getPropertyValue("--ink").trim();
    const value = Number.parseFloat(styles.getPropertyValue("--art-strength"));
    strength = Number.isFinite(value) ? value : 0.9;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    ratio = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    // Small screens need fewer lines to read as the same artwork.
    maxDensity = width < 640 ? 0.6 : width < 1100 ? 0.8 : 1;
    density = Math.min(density, maxDensity);
    if (reducedMotion || !frameId) draw(performance.now());
  }

  function draw(now: number) {
    const time = reducedMotion ? 4 : (now - startedAt) / 1000;
    pointer.x += (pointer.targetX - pointer.x) * 0.06;
    pointer.y += (pointer.targetY - pointer.y) * 0.06;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = width < 640 ? 0.75 : 0.9;
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    // Narrow screens put text over more of the art, so it is drawn more quietly there.
    const quiet = width < 640 ? 0.7 : 1;
    ctx.globalAlpha = strength * quiet * sceneOpacity(window.scrollY, height);

    const scene = buildScene({
      width,
      height,
      time,
      scrollY: window.scrollY,
      pointerX: reducedMotion ? 0 : pointer.x,
      pointerY: reducedMotion ? 0 : pointer.y,
      density,
    });
    for (const figure of scene) {
      ctx.beginPath();
      drawFigure(ctx, figure);
      ctx.stroke();
    }
  }

  function loop(now: number) {
    frameId = requestAnimationFrame(loop);
    const interval = now - pointerAt < POINTER_ACTIVE_MS ? ACTIVE_FRAME_MS : IDLE_FRAME_MS;
    if (now - lastFrame < interval - 1) return;
    lastFrame = now;

    const began = performance.now();
    draw(now);
    const took = performance.now() - began;

    slowFrames = took > BUDGET_MS ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 12 && density > 0.3) {
      density = Math.max(0.3, density - 0.15);
      slowFrames = 0;
    }
  }

  function start() {
    if (reducedMotion || frameId || document.hidden) return;
    if (pausedAt) {
      startedAt += performance.now() - pausedAt;
      pausedAt = 0;
    }
    frameId = requestAnimationFrame(loop);
  }

  function stop() {
    if (!frameId) return;
    cancelAnimationFrame(frameId);
    frameId = 0;
    pausedAt = performance.now();
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    pointer.targetX = (event.clientX / Math.max(1, width)) * 2 - 1;
    pointer.targetY = (event.clientY / Math.max(1, height)) * 2 - 1;
    pointerAt = performance.now();
  }

  function onScroll() {
    if (reducedMotion) draw(performance.now());
  }

  function onVisibility() {
    if (document.hidden) stop();
    else start();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);

  readColors();
  resize();
  start();

  return {
    refreshColors() {
      readColors();
      if (reducedMotion) draw(performance.now());
    },
    setReducedMotion(value) {
      reducedMotion = value;
      if (value) {
        stop();
        draw(performance.now());
      } else {
        start();
      }
    },
    destroy() {
      stop();
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
