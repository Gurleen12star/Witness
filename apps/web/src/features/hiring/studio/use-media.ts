import { useCallback, useEffect, useRef, useState } from "react";
import { createLevelMeter, type LevelMeter } from "@/features/workspace/coach/level";

export type MediaState = "off" | "asking" | "on" | "blocked";

/**
 * The student's camera and microphone. The picture is shown back to them and the microphone moves a
 * level bar: neither is recorded or sent anywhere.
 */
export function useMedia() {
  const [camera, setCamera] = useState<MediaState>("off");
  const [mic, setMic] = useState<MediaState>("off");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [meter] = useState<LevelMeter>(createLevelMeter);
  const video = useRef<MediaStream | null>(null);
  const audio = useRef<MediaStream | null>(null);

  const stop = (held: { current: MediaStream | null }) => {
    held.current?.getTracks().forEach((track) => track.stop());
    held.current = null;
  };
  const stopCamera = useCallback(() => {
    stop(video);
    setStream(null);
    setCamera("off");
  }, []);
  const stopMic = useCallback(() => {
    stop(audio);
    meter.stop();
    setMic("off");
  }, [meter]);
  const startCamera = useCallback(async () => {
    setCamera("asking");
    try {
      const found = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, facingMode: "user" },
      });
      stop(video);
      video.current = found;
      setStream(found);
      setCamera("on");
    } catch {
      setCamera("blocked");
    }
  }, []);
  const startMic = useCallback(async () => {
    setMic("asking");
    try {
      const found = await navigator.mediaDevices.getUserMedia({ audio: true });
      stop(audio);
      audio.current = found;
      meter.listen(found);
      setMic("on");
    } catch {
      setMic("blocked");
    }
  }, [meter]);
  useEffect(
    () => () => {
      stop(video);
      stop(audio);
      meter.stop();
    },
    [meter],
  );
  return { camera, mic, stream, meter, startCamera, stopCamera, startMic, stopMic };
}
export type Media = ReturnType<typeof useMedia>;
