import { artMeta, artwork } from "./artwork";
import {
  buildScene,
  CONTOUR_OPACITY,
  placements,
  sceneOpacity,
  type Stroke,
  type Transform,
} from "./scene";
import { trefoilLines, type Polyline } from "./trefoil";

export type LineArtOptions = {
  /** Draw every figure complete and still, and never animate. */
  reducedMotion: boolean;
};

export type LineArtController = {
  refreshColors(): void;
  setReducedMotion(value: boolean): void;
  destroy(): void;
};

// Fine lines look the same at 1.5x as at 2x, for under three fifths of the pixels to paint.
const MAX_DPR = 1.5;
const MAX_SPRITE_PX = 2048;
/** How far (as a share of the ribbon) the pen moves before the ribbon is cut out again. */
const CUT_STEP = 0.006;
/** Full frame rate where the machine keeps up; it steps down to 30, then 20, if it can't. */
const IDLE_FRAME_MS = 1000 / 60;
const STEADY_FRAME_MS = 1000 / 30;
const ACTIVE_FRAME_MS = 1000 / 60;
const SLOW_FRAME_MS = 1000 / 20;
const POINTER_ACTIVE_MS = 1200;
const BUDGET_MS = 9;
/**
 * The figures keep drawing, holding and erasing themselves for as long as the page is open. To
 * stay light, frames are capped, skipped while the hero is scrolled away or the tab is hidden,
 * and dropped to 20 fps on a machine that falls behind. Only a device that still can't keep up at
 * 20 fps settles on the finished art.
 */
/** Quick frames in a row before a slowed background speeds up again. */
const RECOVER_AFTER_QUICK_FRAMES = 180;

type Sprite = {
  image: HTMLCanvasElement;
  width: number;
  height: number;
  pxPerUnit: number;
};

/** The ribbon's pen loops joined end to end, with the distance travelled at each point. */
function preparePen() {
  const xs: number[] = [];
  const ys: number[] = [];
  const radii: number[] = [];
  const distance: number[] = [];
  let travelled = 0;
  for (const loop of artwork.ribbon.pen) {
    // Close each loop so the pen finishes where it started.
    const points = loop.length > 0 && loop[0] ? [...loop, loop[0]] : loop;
    points.forEach(([x, y, r], index) => {
      if (index > 0) travelled += Math.hypot(x - (xs.at(-1) ?? x), y - (ys.at(-1) ?? y));
      xs.push(x);
      ys.push(y);
      radii.push(r);
      distance.push(travelled);
    });
  }
  return { xs, ys, radii, distance, total: travelled };
}

/**
 * Draws the brand line art into a fixed, full-viewport canvas, as if each figure were being drawn
 * by hand in a loop.
 *
 * - Top left: the twisted trefoil ribbon, its lines traced one after another
 * - Bottom right: the exact ribbon from the brand PDF, revealed by a pen that travels along the
 *   middle of the band, lobe by lobe
 * - Centre: the 22 contour rings from the PDF, drawn from the inside out
 *
 * 30 fps, rising to 60 fps while the pointer moves, 20 fps on devices that fall behind; paused in
 * hidden tabs; complete and still with reduced motion.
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
  const pen = preparePen();

  let reducedMotion = options.reducedMotion;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let color = "#ffffff";
  let strength = 0.9;
  let ribbonSprite: Sprite | null = null;
  let ribbonMask: HTMLCanvasElement | null = null;
  /** The finished ribbon at display size, and the part-drawn cut of it (see fittedRibbon). */
  let fitted: { canvas: HTMLCanvasElement; scale: number } | null = null;
  let cut: { canvas: HTMLCanvasElement; head: number; tail: number; size: number } | null = null;
  /**
   * The ribbon has a canvas of its own, above the main one, that the GPU moves and turns: its
   * pixels change only while it's being drawn or erased, not every frame.
   */
  // A fixed frame the size of the screen clips the turning layer, so it never widens the page.
  const frame = document.createElement("div");
  frame.setAttribute("aria-hidden", "true");
  frame.className = "line-art-layer";
  Object.assign(frame.style, {
    position: "fixed",
    inset: "0",
    zIndex: "-10",
    overflow: "hidden",
    pointerEvents: "none",
  });
  const layer = document.createElement("canvas");
  Object.assign(layer.style, {
    position: "absolute",
    top: "0",
    left: "0",
    transformOrigin: "0 0",
    willChange: "transform, opacity",
    opacity: "0",
  });
  frame.append(layer);
  canvas.after(frame);
  const layerContext = layer.getContext("2d");
  let layerSource: HTMLCanvasElement | null = null;
  let layerKey = "";
  const bornAt = performance.now();
  let frameId = 0;
  let lastFrame = 0;
  let idleInterval = IDLE_FRAME_MS;
  let startedAt = performance.now();
  let pausedAt = 0;
  let slowFrames = 0;
  let stuck = 0;
  let pointerAt = -Infinity;
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  function readColors() {
    const styles = getComputedStyle(document.documentElement);
    color = styles.getPropertyValue("--art-line").trim() || styles.getPropertyValue("--ink").trim();
    const value = Number.parseFloat(styles.getPropertyValue("--art-strength"));
    strength = Number.isFinite(value) ? value : 0.9;
  }

  /** The exact ribbon, rasterised once per size and colour. */
  function buildRibbon() {
    const figure = artwork.ribbon;
    const cssWidth = placements(width, height).ribbon.width;
    let pxPerUnit = (cssWidth / figure.size[0]) * ratio;
    pxPerUnit = Math.min(pxPerUnit, MAX_SPRITE_PX / Math.max(...figure.size));
    const w = Math.ceil(figure.size[0] * pxPerUnit) + 4;
    const h = Math.ceil(figure.size[1] * pxPerUnit) + 4;
    const image = document.createElement("canvas");
    image.width = w;
    image.height = h;
    const g = image.getContext("2d");
    if (g) {
      g.translate(w / 2, h / 2);
      g.scale(pxPerUnit, pxPerUnit);
      g.fillStyle = color;
      for (const d of figure.paths) g.fill(new Path2D(d));
    }
    ribbonSprite = { image, width: w, height: h, pxPerUnit };
    fitted = null;
    cut = null;
    layerKey = "";
    ribbonMask = document.createElement("canvas");
    ribbonMask.width = w;
    ribbonMask.height = h;
  }

  /** The part of the ribbon the pen has drawn: the band between tail and head. */
  function revealRibbon(sprite: Sprite, mask: HTMLCanvasElement, stroke: Stroke) {
    const m = mask.getContext("2d");
    if (!m) return sprite.image;
    m.globalCompositeOperation = "source-over";
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.clearRect(0, 0, mask.width, mask.height);
    const from = stroke.tail * pen.total;
    const to = stroke.head * pen.total;
    if (to <= from) return mask;

    m.setTransform(sprite.pxPerUnit, 0, 0, sprite.pxPerUnit, sprite.width / 2, sprite.height / 2);
    m.beginPath();
    for (let i = 0; i < pen.distance.length; i++) {
      const d = pen.distance[i] ?? 0;
      if (d < from || d > to) continue;
      const x = pen.xs[i] ?? 0;
      const y = pen.ys[i] ?? 0;
      const r = pen.radii[i] ?? 0;
      m.moveTo(x + r, y);
      m.arc(x, y, r, 0, Math.PI * 2);
    }
    m.fillStyle = "#000";
    m.fill();
    m.globalCompositeOperation = "source-in";
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.drawImage(sprite.image, 0, 0);
    return mask;
  }

  /**
   * The finished ribbon, resampled once to the size it's shown at. Drawing the big sprite scaled
   * down, every frame, was most of the page's work; a copy at the right size is drawn at 1:1.
   */
  function fittedRibbon(sprite: Sprite, t: Transform): HTMLCanvasElement | null {
    const size = (t.scale / sprite.pxPerUnit) * ratio;
    if (fitted && Math.abs(fitted.scale - size) / size < 0.02) return fitted.canvas;
    const w = Math.max(1, Math.round(sprite.width * size));
    const h = Math.max(1, Math.round(sprite.height * size));
    const canvas = fitted?.canvas ?? document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d");
    if (!c) return null;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.clearRect(0, 0, w, h);
    c.drawImage(sprite.image, 0, 0, w, h);
    fitted = { canvas, scale: size };
    return canvas;
  }

  /**
   * The ribbon part-drawn, at display size: the pen's circles cut the fitted copy out on a canvas
   * of the same size, so nothing is scaled each frame. The cut is reused while the pen hasn't
   * moved by a visible amount.
   */
  function revealFitted(sprite: Sprite, fittedCanvas: HTMLCanvasElement, stroke: Stroke) {
    const size = fitted?.scale ?? 1;
    if (
      cut &&
      cut.size === size &&
      Math.abs(cut.head - stroke.head) < CUT_STEP &&
      Math.abs(cut.tail - stroke.tail) < CUT_STEP
    ) {
      return cut.canvas;
    }
    const canvas = cut?.canvas ?? document.createElement("canvas");
    if (canvas.width !== fittedCanvas.width || canvas.height !== fittedCanvas.height) {
      canvas.width = fittedCanvas.width;
      canvas.height = fittedCanvas.height;
    }
    const m = canvas.getContext("2d");
    if (!m) return null;
    m.globalCompositeOperation = "source-over";
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.clearRect(0, 0, canvas.width, canvas.height);
    cut = { canvas, head: stroke.head, tail: stroke.tail, size };
    const from = stroke.tail * pen.total;
    const to = stroke.head * pen.total;
    if (to <= from) return canvas;
    const unit = sprite.pxPerUnit * (canvas.width / sprite.width);
    m.setTransform(unit, 0, 0, unit, canvas.width / 2, canvas.height / 2);
    m.beginPath();
    for (let i = 0; i < pen.distance.length; i++) {
      const d = pen.distance[i] ?? 0;
      if (d < from || d > to) continue;
      const x = pen.xs[i] ?? 0;
      const y = pen.ys[i] ?? 0;
      const r = pen.radii[i] ?? 0;
      m.moveTo(x + r, y);
      m.arc(x, y, r, 0, Math.PI * 2);
    }
    m.fillStyle = "#000";
    m.fill();
    m.globalCompositeOperation = "source-in";
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.drawImage(fittedCanvas, 0, 0);
    return canvas;
  }

  /** Puts a ribbon image on the ribbon layer (only when it changed) and places the layer. */
  function showOnLayer(
    source: HTMLCanvasElement,
    key: string,
    t: Transform,
    alpha: number,
    now: number,
  ) {
    if (!layerContext) return false;
    if (layerKey !== key || layerSource !== source) {
      if (layer.width !== source.width || layer.height !== source.height) {
        layer.width = source.width;
        layer.height = source.height;
        layer.style.width = `${source.width / ratio}px`;
        layer.style.height = `${source.height / ratio}px`;
      }
      layerContext.clearRect(0, 0, layer.width, layer.height);
      layerContext.drawImage(source, 0, 0);
      layerKey = key;
      layerSource = source;
    }
    // The main canvas fades in over 1.6s (in CSS); the layer follows the same curve.
    const fade = Math.min(1, (now - bornAt) / 1600);
    layer.style.opacity = String(alpha * (1 - (1 - fade) ** 3));
    layer.style.transform = `translate(${t.x}px, ${t.y}px) rotate(${t.rotation}rad) translate(-50%, -50%)`;
    return true;
  }

  function drawFitted(canvas: HTMLCanvasElement, t: Transform) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(t.x * ratio, t.y * ratio);
    ctx.rotate(t.rotation);
    ctx.imageSmoothingQuality = "low";
    ctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
    ctx.restore();
  }

  function drawSprite(image: CanvasImageSource, sprite: Sprite, t: Transform) {
    const size = t.scale / sprite.pxPerUnit;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rotation);
    ctx.drawImage(
      image,
      (-sprite.width / 2) * size,
      (-sprite.height / 2) * size,
      sprite.width * size,
      sprite.height * size,
    );
    ctx.restore();
  }

  /** Draws the part of a polyline between tail and head, in CSS pixels. */
  function tracePolyline(line: Polyline, stroke: Stroke, t: Transform) {
    const from = stroke.tail * line.length;
    const to = stroke.head * line.length;
    if (to <= from) return;
    const cos = Math.cos(t.rotation) * t.scale;
    const sin = Math.sin(t.rotation) * t.scale;
    const p = line.points;
    let travelled = 0;
    let drawing = false;
    for (let j = 2; j < p.length; j += 2) {
      const ax = p[j - 2] ?? 0;
      const ay = p[j - 1] ?? 0;
      const bx = p[j] ?? 0;
      const by = p[j + 1] ?? 0;
      const segment = Math.hypot(bx - ax, by - ay);
      const start = travelled;
      travelled += segment;
      if (travelled < from) continue;
      if (start > to) break;
      // Clip the first and last segments to the exact tail and head.
      const s = segment > 0 ? Math.max(0, (from - start) / segment) : 0;
      const e = segment > 0 ? Math.min(1, (to - start) / segment) : 1;
      const x0 = ax + (bx - ax) * s;
      const y0 = ay + (by - ay) * s;
      const x1 = ax + (bx - ax) * e;
      const y1 = ay + (by - ay) * e;
      if (!drawing) {
        ctx.moveTo(t.x + x0 * cos - y0 * sin, t.y + x0 * sin + y0 * cos);
        drawing = true;
      }
      ctx.lineTo(t.x + x1 * cos - y1 * sin, t.y + x1 * sin + y1 * cos);
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    ratio = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    buildRibbon();
    if (reducedMotion || !frameId) draw(performance.now());
  }

  function draw(now: number) {
    if (!ribbonSprite || !ribbonMask) return;
    const time = (now - startedAt) / 1000;
    const still = reducedMotion;
    pointer.x += (pointer.targetX - pointer.x) * 0.06;
    pointer.y += (pointer.targetY - pointer.y) * 0.06;
    const narrow = width < 640;
    const lineCount = narrow ? 12 : 18;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    // Narrow screens put text over more of the art, so it is drawn more quietly there.
    const alpha = strength * (narrow ? 0.7 : 1) * sceneOpacity(window.scrollY, height);
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingQuality = "high";

    const scene = buildScene(
      {
        width,
        height,
        time,
        scrollY: window.scrollY,
        pointerX: still ? 0 : pointer.x,
        pointerY: still ? 0 : pointer.y,
        still,
        trefoilLines: lineCount,
      },
      artMeta,
    );

    // Top left: the trefoil ribbon, line by line.
    const lines = trefoilLines(still ? 4 : time, lineCount, narrow ? 200 : 260);
    ctx.strokeStyle = color;
    ctx.lineWidth = narrow ? 0.8 : 1;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    lines.forEach((line, index) => {
      const stroke = scene.trefoil.strokes[index];
      if (stroke) tracePolyline(line, stroke, scene.trefoil);
    });
    ctx.stroke();

    // Bottom right: the exact ribbon, revealed along its band.
    const { stroke } = scene.ribbon;
    const complete = stroke.head >= 1 && stroke.tail <= 0;
    const whole = fittedRibbon(ribbonSprite, scene.ribbon);
    const ready = whole && (complete ? whole : revealFitted(ribbonSprite, whole, stroke));
    const key = complete ? `whole:${fitted?.scale}` : `cut:${cut?.head}:${cut?.tail}:${cut?.size}`;
    if (ready && showOnLayer(ready, key, scene.ribbon, alpha, now)) {
      // Drawn by the layer.
    } else if (ready) drawFitted(ready, scene.ribbon);
    else {
      const image = complete ? ribbonSprite.image : revealRibbon(ribbonSprite, ribbonMask, stroke);
      drawSprite(image, ribbonSprite, scene.ribbon);
    }

    // Centre: the contour rings, inside out, fainter than the corner figures.
    ctx.globalAlpha = alpha * CONTOUR_OPACITY;
    ctx.lineCap = "butt";
    scene.rings.forEach((t, index) => {
      const ring = rings[index];
      const data = artwork.contours[index];
      if (!ring || !data) return;
      const visible = (t.stroke.head - t.stroke.tail) * data.length;
      if (visible <= 0) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.translate(t.x, t.y);
      ctx.rotate(t.rotation);
      ctx.scale(t.scale, t.scale);
      ctx.lineWidth = data.width;
      const whole = t.stroke.head >= 1 && t.stroke.tail <= 0;
      ctx.setLineDash(whole ? [] : [visible, data.length * 2]);
      ctx.lineDashOffset = -t.stroke.tail * data.length;
      ctx.stroke(ring);
    });
    ctx.setLineDash([]);
  }

  function loop(now: number) {
    frameId = requestAnimationFrame(loop);
    const interval =
      now - pointerAt < POINTER_ACTIVE_MS ? Math.max(ACTIVE_FRAME_MS, idleInterval) : idleInterval;
    if (now - lastFrame < interval - 1) return;
    lastFrame = now;

    // Scrolled well past the hero, the art is faint behind the content: no need to repaint it.
    if (window.scrollY > height * 1.5) return;
    const began = performance.now();
    draw(now);
    const took = performance.now() - began;
    slowFrames = took > BUDGET_MS ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 12) {
      idleInterval = idleInterval < STEADY_FRAME_MS ? STEADY_FRAME_MS : SLOW_FRAME_MS;
      slowFrames = 0;
    }
    // A busy moment (a page transition, a heavy click) mustn't freeze the art for good: after a
    // long run of quick frames it steps back up towards full speed.
    stuck = took < BUDGET_MS / 2 ? stuck + 1 : 0;
    if (stuck > RECOVER_AFTER_QUICK_FRAMES && idleInterval > IDLE_FRAME_MS) {
      idleInterval = idleInterval > STEADY_FRAME_MS ? STEADY_FRAME_MS : IDLE_FRAME_MS;
      stuck = 0;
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

  let scrollFrame = 0;
  function onScroll() {
    // Still art fades with scrolling, so it is redrawn, at most once a frame.
    if (reducedMotion && !scrollFrame)
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        draw(performance.now());
      });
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
      buildRibbon();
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
      frame.remove();
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
