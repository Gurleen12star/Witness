import { useEffect, useRef } from "react";

/** The student's own picture, mirrored as they know it. Shown only here; nothing is recorded. */
export function SelfView({
  stream,
  name = "You",
  className = "",
}: {
  stream: MediaStream | null;
  name?: string;
  className?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);
  return (
    <div className={`studio-self relative overflow-hidden rounded-2xl ${className}`}>
      {stream ? (
        <video
          ref={video}
          autoPlay
          muted
          playsInline
          aria-label="Your camera"
          className="size-full -scale-x-100 object-cover"
        />
      ) : (
        <span aria-hidden="true" className="grid size-full place-items-center">
          <svg
            viewBox="0 0 48 48"
            className="size-1/3 min-h-8 text-white/45"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <circle cx="24" cy="18" r="8" />
            <path d="M9 41c1.600-8 7.700-12 15-12s13.400 4 15 12" />
          </svg>
        </span>
      )}
      <span className="absolute bottom-2 left-2 rounded-md bg-black/55 px-2 py-0.5 text-[0.75rem] font-medium text-white">
        {name}
      </span>
    </div>
  );
}

/** How loud it is, as bars that move without drawing the page again. */
export function LevelBars({ read, on }: { read: () => number; on: boolean }) {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!on) return;
    let frame = 0;
    const draw = () => {
      const level = read();
      root.current?.childNodes.forEach((node, i) => {
        (node as HTMLElement).style.opacity = level * 14 > i ? "1" : "0.22";
      });
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [on, read]);
  return (
    <span ref={root} aria-hidden="true" className="flex h-4 items-center gap-1">
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className={`h-3.5 w-1 rounded-full ${i > 10 ? "bg-signal" : "bg-success"}`}
          style={{ opacity: 0.22 }}
        />
      ))}
    </span>
  );
}
