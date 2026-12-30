import { useCallback, useEffect, useRef, useState } from "react";

export type Recording = { url: string; type: string };

/** Whether this browser can record a camera and a microphone. */
export const canRecord = () =>
  typeof MediaRecorder !== "undefined" && Boolean(globalThis.navigator?.mediaDevices?.getUserMedia);

const TYPES = ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];

/**
 * Records the student, for the student. The film stays in this tab's memory: it's never sent, and
 * it's gone when the report closes unless they save it.
 */
export function useRecorder() {
  const [recording, setRecording] = useState<Recording | null>(null);
  const [on, setOn] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const url = useRef<string | null>(null);

  const stop = useCallback(() => {
    if (recorder.current?.state === "recording") recorder.current.stop();
    recorder.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setOn(false);
  }, []);
  const start = useCallback(async (picture: boolean) => {
    try {
      const found = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: picture && { width: { ideal: 480 }, facingMode: "user" },
      });
      stream.current = found;
      const type = TYPES.find((entry) => MediaRecorder.isTypeSupported(entry));
      const next = new MediaRecorder(found, {
        ...(type ? { mimeType: type } : {}),
        videoBitsPerSecond: 300_000,
        audioBitsPerSecond: 48_000,
      });
      const parts: Blob[] = [];
      next.ondataavailable = (event) => {
        if (event.data.size) parts.push(event.data);
      };
      next.onstop = () => {
        const blob = new Blob(parts, { type: next.mimeType });
        url.current = URL.createObjectURL(blob);
        setRecording({ url: url.current, type: next.mimeType });
      };
      next.start(1000);
      recorder.current = next;
      setOn(true);
    } catch {
      // Blocked, or no camera and microphone: the interview goes on without a film.
      setOn(false);
    }
  }, []);
  useEffect(
    () => () => {
      stop();
      if (url.current) URL.revokeObjectURL(url.current);
    },
    [stop],
  );
  return { on, recording, start, stop };
}
