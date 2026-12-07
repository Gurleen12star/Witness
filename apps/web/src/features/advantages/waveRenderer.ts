import { waveLines } from "./wave";

/** The same colour, fully transparent, so a gradient fades out without turning grey. */
function clear(colour: string) {
  const hex = /^#([0-9a-f]{6})$/i.exec(colour)?.[1];
  if (!hex) return "rgba(255,107,26,0)";
  const n = Number.parseInt(hex, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},0)`;
}

export type WaveController = { refresh(): void; destroy(): void };

const MAX_DPR = 2;
const FRAME_MS = 1000 / 30;

/**
 * Draws the wave into a canvas: 30 fps while it is on screen, paused otherwise, a single still
 * frame with reduced motion. Colours come from the page's signal tokens, so it follows the theme.
 */
export function createWave(canvas: HTMLCanvasElement, still: boolean): WaveController {
  const context = canvas.getContext("2d");
  if (!context) return { refresh() {}, destroy() {} };
  const ctx = context;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let frame = 0;
  let last = 0;
  let onScreen = false;
  let signal = "#ff6b1a";
  let glow = "#ffb27a";
  let dark = true;
  const startedAt = performance.now();

  function readColours() {
    const styles = getComputedStyle(document.documentElement);
    signal = styles.getPropertyValue("--signal").trim() || signal;
    dark = document.documentElement.classList.contains("dark");
    glow = dark ? "#ffc799" : "#9a3412";
  }

  function draw(now: number) {
    const time = still ? 2 : (now - startedAt) / 1000;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const gradient = ctx.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, clear(signal));
    gradient.addColorStop(0.25, signal);
    gradient.addColorStop(0.65, glow);
    gradient.addColorStop(1, signal);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1;
    ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
    const lines = waveLines({
      width,
      height,
      time,
      lines: width < 640 ? 44 : 72,
      points: width < 640 ? 90 : 160,
    });
    for (const line of lines) {
      ctx.globalAlpha = (dark ? 0.38 : 0.5) * line.brightness;
      ctx.beginPath();
      const p = line.points;
      ctx.moveTo(p[0] ?? 0, p[1] ?? 0);
      for (let j = 2; j < p.length; j += 2) ctx.lineTo(p[j] ?? 0, p[j + 1] ?? 0);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    if (now - last < FRAME_MS - 1) return;
    last = now;
    draw(now);
  }

  function update() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (still || !onScreen || document.hidden) {
      draw(performance.now());
      return;
    }
    frame = requestAnimationFrame(loop);
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(box.width));
    height = Math.max(1, Math.round(box.height));
    ratio = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    draw(performance.now());
  }

  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const view = new IntersectionObserver(([entry]) => {
    onScreen = Boolean(entry?.isIntersecting);
    update();
  });
  view.observe(canvas);
  document.addEventListener("visibilitychange", update);
  readColours();
  resize();

  return {
    refresh() {
      readColours();
      draw(performance.now());
    },
    destroy() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange", update);
    },
  };
}
