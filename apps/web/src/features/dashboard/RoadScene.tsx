import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { stretch, themeFor } from "./roadmap-theme";

type Point = { x: number; y: number };

type Props = {
  roadmap: string;
  /** How many levels the journey has: the road gets a checkpoint after each. */
  levels: number;
  /** 0 to 1: how far along the road the student has travelled. */
  share: number;
  /** Where the picture is used, for its height. */
  size?: "card" | "banner";
  /** The name that screen readers hear. */
  label: string;
};

const BASE_WIDTH = 360;
const HEIGHT = 132;
const TRAVEL_MS = 1400;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * A winding road with a checkpoint after every level. The dashes on the road drift towards the
 * finish, the part already travelled is painted over in the road's colour, and a traveller
 * rides along it to where the student has reached. Every roadmap has its own road, scenery and
 * colour. It is a picture: the figures it shows are also written out beside it.
 */
export function RoadScene({ roadmap, levels, share, size = "card", label }: Props) {
  const theme = themeFor(roadmap);
  const id = useId();
  const road = useRef<SVGPathElement>(null);
  const paint = useRef<SVGPathElement>(null);
  const rider = useRef<SVGGElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const played = useRef(false);
  const [stops, setStops] = useState<Point[]>([]);
  // The picture is as wide as the space it's given, so the road always fills it end to end.
  const [measured, setMeasured] = useState<number | null>(null);
  const width = measured ?? BASE_WIDTH;
  const factor = width / BASE_WIDTH;
  const roadPath = useMemo(() => stretch(theme.road, factor), [theme.road, factor]);
  const clamped = Math.max(0, Math.min(1, share));

  useLayoutEffect(() => {
    const element = svg.current;
    if (!element) return;
    const fit = () => {
      const box = element.getBoundingClientRect();
      if (box.width > 0 && box.height > 0)
        setMeasured(Math.max(BASE_WIDTH, Math.round((HEIGHT * box.width) / box.height)));
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Where along the road each checkpoint sits.
  useLayoutEffect(() => {
    const path = road.current;
    if (measured === null || !path || typeof path.getTotalLength !== "function") return;
    const length = path.getTotalLength();
    setStops(
      Array.from({ length: levels + 1 }, (_, index) => {
        const point = path.getPointAtLength((length * index) / levels);
        return { x: point.x, y: point.y };
      }),
    );
  }, [roadmap, levels, roadPath, measured]);

  // The traveller drives from the start to where the student has got to, once.
  useEffect(() => {
    const path = road.current;
    const ridden = paint.current;
    const marker = rider.current;
    if (
      measured === null ||
      !path ||
      !ridden ||
      !marker ||
      typeof path.getTotalLength !== "function"
    )
      return;
    const length = path.getTotalLength();
    const draw = (portion: number) => {
      const point = path.getPointAtLength(length * portion);
      marker.setAttribute("transform", `translate(${point.x} ${point.y})`);
      ridden.style.strokeDasharray = `${portion * 100} 100`;
    };
    // Resized after it has played: put the traveller where it belongs, with no second trip.
    if (prefersReducedMotion() || played.current) return draw(clamped);
    played.current = true;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / TRAVEL_MS);
      draw(ease(t) * clamped);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    draw(0);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [roadmap, clamped, roadPath, measured]);

  const reached = (index: number) => clamped >= index / levels - 0.001;

  return (
    <svg
      role="img"
      aria-label={label}
      ref={svg}
      viewBox={`0 0 ${width} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      className={`road-scene block w-full ${size === "banner" ? "h-44 sm:h-52" : "h-32"}`}
      style={{ "--road": theme.accent } as CSSProperties}
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect width={width} height={HEIGHT} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <g transform={`scale(${factor} 1)`}>{theme.scenery(`${id}-scenery`)}</g>
        {/* The tarmac, then the dashes down its middle that drift towards the finish. */}
        <path
          ref={road}
          d={roadPath}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="15"
          className="road-tarmac"
        />
        <path
          d={roadPath}
          fill="none"
          strokeLinecap="round"
          strokeWidth="2"
          strokeDasharray="5 9"
          className="road-dashes"
        />
        {/* The part already travelled, painted over the road. */}
        <path
          ref={paint}
          d={roadPath}
          pathLength={100}
          fill="none"
          strokeLinecap="round"
          strokeWidth="5"
          strokeDasharray="0 100"
          className="road-travelled"
        />
        {stops.map((stop, index) => {
          const last = index === stops.length - 1;
          return (
            <g
              key={index}
              transform={`translate(${stop.x} ${stop.y})`}
              data-stop={reached(index) ? "reached" : "ahead"}
            >
              <g
                className="road-pop"
                style={{ animationDelay: `${180 + index * 90}ms` } as CSSProperties}
              >
                {last ? (
                  <path
                    d="M-1 4V-14l12 4.5-12 4.5"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    className="road-flag"
                  />
                ) : (
                  <circle r="6.5" strokeWidth="2.5" className="road-stop" />
                )}
              </g>
            </g>
          );
        })}
        <g ref={rider} className="road-rider-wrap">
          <circle r="11" className="road-halo" />
          <circle r="5.5" className="road-rider" strokeWidth="2.5" />
        </g>
      </g>
    </svg>
  );
}
