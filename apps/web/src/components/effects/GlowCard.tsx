import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { MagnifyTitle } from "./MagnifyTitle";
import { prefersReducedMotion } from "@/lib/motion";

/** The most a card leans towards the pointer, in degrees. */
const MAX_TILT = 6;
/** Sent when a card is tapped, so the card tapped before it lets go. */
const TOUCHED = "witness:glow-card-touched";

/** Counts the times the card under it has lit up, so its title can play the lens each time. */
const SweepContext = createContext(0);

type Props = Omit<ButtonHTMLAttributes<HTMLElement>, "type"> & {
  as?: "div" | "li" | "button";
  type?: "button";
  /** Keeps the card lit after the pointer leaves, for a card that stays chosen. */
  active?: boolean;
  /** Called each time the card lights up from a pointer, a tap or the keyboard. */
  onActivate?: () => void;
  children: ReactNode;
};

/**
 * A card that comes alive under the pointer: it grows with a little spring, leans towards the
 * cursor, and an orange light runs around its border. On touch screens a tap lights it until
 * another card is tapped; from the keyboard, focusing something inside it does. The card must be
 * positioned (relative or absolute) by the caller.
 */
export function GlowCard({
  as = "div",
  active = false,
  onActivate,
  className = "",
  children,
  ...rest
}: Props) {
  const ref = useRef<HTMLElement>(null);
  const frame = useRef(0);
  const [lit, setLit] = useState(false);
  const [sweep, setSweep] = useState(0);

  const light = () => {
    setLit(true);
    setSweep((count) => count + 1);
    onActivate?.();
  };

  const settle = () => {
    cancelAnimationFrame(frame.current);
    if (ref.current) ref.current.style.rotate = "";
  };

  // A tap elsewhere on the page's cards lets this one go.
  useEffect(() => {
    const letGo = (event: Event) => {
      if ((event as CustomEvent<EventTarget>).detail !== ref.current) setLit(false);
    };
    window.addEventListener(TOUCHED, letGo);
    return () => {
      window.removeEventListener(TOUCHED, letGo);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const lean = (event: PointerEvent<HTMLElement>) => {
    const card = ref.current;
    if (!card || prefersReducedMotion()) return;
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const box = card.getBoundingClientRect();
      const x = Math.min(0.5, Math.max(-0.5, (clientX - box.left) / box.width - 0.5));
      const y = Math.min(0.5, Math.max(-0.5, (clientY - box.top) / box.height - 0.5));
      const amount = Math.min(1, Math.hypot(x, y) * 2);
      // Turning about this axis lifts the side nearest the cursor towards the viewer.
      card.style.rotate = amount < 0.01 ? "" : `${-y} ${x} 0 ${(-MAX_TILT * amount).toFixed(2)}deg`;
    });
  };

  const Tag = as;
  return (
    <Tag
      {...rest}
      {...(as === "button" ? { type: "button" as const } : {})}
      // One ref type for whichever element the card renders as.
      ref={ref as never}
      data-active={lit || active || undefined}
      className={`glow-card isolate ${className}`}
      onPointerEnter={(event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") light();
      }}
      onPointerMove={(event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") lean(event);
      }}
      onPointerLeave={(event: PointerEvent<HTMLElement>) => {
        if (event.pointerType !== "mouse") return;
        setLit(false);
        settle();
      }}
      onPointerDown={(event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") return;
        window.dispatchEvent(new CustomEvent(TOUCHED, { detail: event.currentTarget }));
        light();
      }}
      onFocus={(event: FocusEvent<HTMLElement>) => {
        if (event.target.matches(":focus-visible")) light();
      }}
      onBlur={(event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setLit(false);
      }}
    >
      <SweepContext.Provider value={sweep}>{children}</SweepContext.Provider>
    </Tag>
  );
}

/** A card title that swells when its card lights up, with the magnifying lens across it. */
export function GlowTitle({ text }: { text: string }) {
  const sweep = useContext(SweepContext);
  return (
    <span className="glow-title">
      <MagnifyTitle text={text} sweep={sweep} />
    </span>
  );
}
