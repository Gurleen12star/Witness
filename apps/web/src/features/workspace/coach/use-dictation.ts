import { useCallback, useEffect, useRef, useState } from "react";
import { canListen, listenOnce, stopSpeaking } from "./voice";

/**
 * Speaking instead of typing: words are added to the end of a text as they're heard, until it's
 * stopped. The browser ends a session at each pause; this one goes on.
 */
export function useDictation(onText: (text: string) => void) {
  const [hearing, setHearing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const session = useRef<{ stop: () => void } | null>(null);
  const on = useRef(false);
  const tell = useRef(onText);
  useEffect(() => {
    tell.current = onText;
  });
  const stop = useCallback(() => {
    on.current = false;
    session.current?.stop();
    session.current = null;
    setHearing(false);
  }, []);
  const start = useCallback(
    (from: string) => {
      if (!canListen() || on.current) return;
      stopSpeaking();
      on.current = true;
      setHearing(true);
      setProblem(null);
      let base = from.trim();
      const listen = () => {
        const next = listenOnce("en-IN", (words) =>
          tell.current(base ? `${base} ${words}` : words),
        );
        session.current = next;
        next.done.then(
          (words) => {
            if (words) {
              base = base ? `${base} ${words}` : words;
              tell.current(base);
            }
            if (on.current) window.setTimeout(() => on.current && listen(), 150);
          },
          (reason: unknown) => {
            setProblem(
              `${reason instanceof Error ? reason.message : "Voice didn't work."} You can type instead.`,
            );
            stop();
          },
        );
      };
      listen();
    },
    [stop],
  );
  useEffect(() => stop, [stop]);
  return { hearing, problem, start, stop, able: canListen() };
}
