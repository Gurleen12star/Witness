import { artMeta, artwork, type ArtFigure } from "./artwork";
import { buildScene, placements, sceneOpacity, type Transform } from "./scene";

export type LineArtOptions = {
  /** Draw one still frame (the original artwork) and never animate. */
  reducedMotion: boolean;
};

export type LineArtController = {
  refreshColors(): void;
  setReducedMotion(value: boolean): void;
  destroy(): void;
};

const MAX_DPR = 2;
const MAX_SPRITE_PX = 2048;
const IDLE_FRAME_MS = 1000 / 30;
const ACTIVE_FRAME_MS = 1000 / 60;
const SLOW_FRAME_MS = 1000 / 20;
const POINTER_ACTIVE_MS = 1200;
const BUDGET_MS = 9;

type Sprite = { image: CanvasImageSource; width: number; height: number; pxPerUnit: number };

/**
 * Draws the brand line art into a fixed, full-viewport canvas.
 *
 * The large figures are rasterised once per size and colour, then only moved and turned each
 * frame, which costs a few image draws. The contour rings are 22 small paths filled per frame so
 * each can ripple on its own.
 *
 * - 30 fps, rising to 60 fps while the pointer moves; 20 fps on devices that fall behind
 * - Paused while the tab is hidden
 * - With reduced motion, one still frame of the original artwork
 */
export function createLineArt(
  canvas: HTMLCanvasElement,
  options: LineArtOptions,
): LineArtController {
  const context = canvas.getContext("2d", { alpha: true });
  if (!context || typeof Path2D === "undefined") {
    return { refreshColors() {}, setReducedMotion() {}, destroy() {} };
  }
  const ctx = context;
  const rings = artwork.contours.map((ring) => new Path2D(ring.path));

  let reducedMotion = options.reducedMotion;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let color = "#ffffff";
  let strength = 0.9;
  let sprites: { spiral: Sprite; spiralCore: Sprite; ribbon: Sprite } | null = null;
  let frameId = 0;
  let lastFrame = 0;
  let idleInterval = IDLE_FRAME_MS;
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

  function rasterise(figure: ArtFigure, cssWidth: number): Sprite {
    // Leave headroom for the ribbon's breathing so the bitmap is never enlarged.
    let pxPerUnit = (cssWidth / figure.size[0]) * ratio * 1.05;
    const longest = Math.max(figure.size[0], figure.size[1]);
    pxPerUnit = Math.min(pxPerUnit, MAX_SPRITE_PX / longest);
    const w = Math.ceil(figure.size[0] * pxPerUnit) + 4;
    const h = Math.ceil(figure.size[1] * pxPerUnit) + 4;
    const surface = document.createElement("canvas");
    surface.width = w;
    surface.height = h;
    const g = surface.getContext("2d");
    if (g) {
      g.translate(w / 2, h / 2);
      g.scale(pxPerUnit, pxPerUnit);
      g.fillStyle = color;
      for (const d of figure.paths) g.fill(new Path2D(d));
    }
    return { image: surface, width: w, height: h, pxPerUnit };
  }

  function buildSprites() {
    const place = placements(width, height);
    sprites = {
      spiral: rasterise(artwork.spiral, place.spiral.width),
      spiralCore: rasterise(
        artwork.spiralCore,
        (place.spiral.width * artwork.spiralCore.size[0]) / artwork.spiral.size[0],
      ),
      ribbon: rasterise(artwork.ribbon, place.ribbon.width),
    };
  }

  function drawSprite(sprite: Sprite, t: Transform) {
    const size = t.scale / sprite.pxPerUnit;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rotation);
    ctx.drawImage(
      sprite.image,
      (-sprite.width / 2) * size,
      (-sprite.height / 2) * size,
      sprite.width * size,
      sprite.height * size,
    );
    ctx.restore();
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    ratio = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    buildSprites();
    if (reducedMotion || !frameId) draw(performance.now());
  }

  function draw(now: number) {
    if (!sprites) return;
    const time = reducedMotion ? 0 : (now - startedAt) / 1000;
    pointer.x += (pointer.targetX - pointer.x) * 0.06;
    pointer.y += (pointer.targetY - pointer.y) * 0.06;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    // Narrow screens put text over more of the art, so it is drawn more quietly there.
    const quiet = width < 640 ? 0.7 : 1;
    ctx.globalAlpha = strength * quiet * sceneOpacity(window.scrollY, height);
    ctx.imageSmoothingQuality = "high";

    const scene = buildScene(
      {
        width,
        height,
        time,
        scrollY: window.scrollY,
        pointerX: reducedMotion ? 0 : pointer.x,
        pointerY: reducedMotion ? 0 : pointer.y,
      },
      artMeta,
    );

    drawSprite(sprites.spiral, scene.spiral);
    drawSprite(sprites.spiralCore, scene.spiralCore);
    drawSprite(sprites.ribbon, scene.ribbon);

    ctx.fillStyle = color;
    scene.rings.forEach((t, index) => {
      const ring = rings[index];
      if (!ring) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.translate(t.x, t.y);
      ctx.rotate(t.rotation);
      ctx.scale(t.scale, t.scale);
      ctx.fill(ring);
    });
  }

  function loop(now: number) {
    frameId = requestAnimationFrame(loop);
    const interval = now - pointerAt < POINTER_ACTIVE_MS ? ACTIVE_FRAME_MS : idleInterval;
    if (now - lastFrame < interval - 1) return;
    lastFrame = now;

    const began = performance.now();
    draw(now);
    const took = performance.now() - began;
    slowFrames = took > BUDGET_MS ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 12) idleInterval = SLOW_FRAME_MS;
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
      buildSprites();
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
