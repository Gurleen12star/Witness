import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, subscribeToMotion } from "@/lib/motion";
import { savesData } from "@/lib/saver";
import { subscribeToTheme } from "@/lib/theme";
import type { LineArtController } from "./renderer";

/**
 * The animated brand background. The canvas is part of the server-rendered page, but the drawing
 * code is a separate chunk loaded after hydration, so it never delays the first paint.
 */
export function LineArtBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window.matchMedia !== "function" || savesData()) return;

    let controller: LineArtController | undefined;
    let cancelled = false;
    let unsubscribeMotion = () => {};
    const unsubscribeTheme = subscribeToTheme(() => controller?.refreshColors());

    import("./renderer")
      .then(({ createLineArt }) => {
        if (cancelled) return;
        controller = createLineArt(canvas, { reducedMotion: prefersReducedMotion() });
        unsubscribeMotion = subscribeToMotion(() =>
          controller?.setReducedMotion(prefersReducedMotion()),
        );
        setReady(true);
      })
      .catch(() => {
        // The background is decoration. If its chunk fails to load the page still works.
      });

    return () => {
      cancelled = true;
      unsubscribeMotion();
      unsubscribeTheme();
      controller?.destroy();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-ready={ready}
      className="line-art pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh w-full opacity-0 transition-opacity duration-[1600ms] ease-out data-[ready=true]:opacity-100"
    />
  );
}
