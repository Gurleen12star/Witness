import { useEffect, useRef, useState, type ComponentProps } from "react";

/**
 * A code or output box that may scroll. When its text really is larger than the box, it can be
 * reached with the Tab key, so that the arrow keys scroll it; a box that fits adds no Tab stop.
 */
export function ScrollPre({
  label,
  children,
  ...rest
}: ComponentProps<"pre"> & { /** What a screen reader calls it. */ label: string }) {
  const box = useRef<HTMLPreElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () =>
      setScrolls(
        element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight,
      );
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    return () => watch.disconnect();
  }, [children]);

  return (
    <pre
      {...rest}
      ref={box}
      {...(scrolls ? { tabIndex: 0, role: "group", "aria-label": label } : {})}
    >
      {children}
    </pre>
  );
}
