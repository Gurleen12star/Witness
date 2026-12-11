import { useEffect, useRef, useState } from "react";
import { Container } from "@/components/ui/Container";
import { advantages } from "@/content/landing";
import { subscribeToTheme } from "@/lib/theme";
import type { WaveController } from "./waveRenderer";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { useReducedMotion } from "@/lib/motion";

/**
 * Why Witness, under a flowing band of orange lines. The band is drawn by a separate chunk loaded
 * after the page is interactive; without it the section reads the same.
 */
export function Advantages() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  const still = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window.matchMedia !== "function") return;
    let controller: WaveController | undefined;
    let cancelled = false;
    const unsubscribe = subscribeToTheme(() => controller?.refresh());
    import("./waveRenderer")
      .then(({ createWave }) => {
        if (cancelled) return;
        controller = createWave(canvas, still);
        setReady(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      unsubscribe();
      controller?.destroy();
    };
  }, [still]);

  return (
    <section
      id="advantages"
      aria-labelledby="advantages-title"
      className="relative overflow-hidden border-t border-line bg-canvas py-20 sm:py-24 lg:py-28"
    >
      <Container>
        <div className="max-w-2xl">
          <HoverHeading
            id="advantages-title"
            className="text-[clamp(1.875rem,1.4rem+1.8vw,2.75rem)] leading-[1.1] font-[650] tracking-[-0.025em] text-balance text-ink"
          >
            {advantages.title}
          </HoverHeading>
          <p className="mt-4 text-[1.0625rem] leading-relaxed text-pretty text-muted">
            {advantages.lead}
          </p>
        </div>
      </Container>

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-ready={ready}
        className="mt-6 block h-[clamp(16rem,34vw,28rem)] w-full opacity-0 transition-opacity duration-1000 data-[ready=true]:opacity-100"
      />

      <Container>
        <dl className="-mt-6 grid gap-10 sm:grid-cols-3 sm:gap-8">
          {advantages.points.map((point) => (
            <div key={point.name}>
              <dt className="bg-linear-to-r from-signal to-code-number bg-clip-text text-[clamp(2.25rem,1.6rem+2.4vw,3.5rem)] leading-none font-semibold tracking-[-0.03em] text-transparent">
                {point.name}
              </dt>
              <dd className="mt-3 max-w-xs text-[0.9375rem] text-muted">{point.detail}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
