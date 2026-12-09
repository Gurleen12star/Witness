/**
 * How loud Witty's conversation is right now, from 0 to 1, for the waves around its face.
 *
 * - From a live stream: the microphone while the student talks, or Witty's realtime voice.
 * - Without a stream (the browser's own speech synthesis gives none): a speech-like envelope,
 *   with a bump on each word it reports.
 */
export type LevelMeter = {
  /** The current level, smoothed. Read every animation frame. */
  read: () => number;
  /** Follows a live audio stream until `stop` or another stream. */
  listen: (stream: MediaStream) => void;
  /** Follows an imagined voice: for speech the browser plays without giving us its sound. */
  imagine: (on: boolean) => void;
  /** A spoken word: a short bump while imagining. */
  word: () => void;
  stop: () => void;
};

export function createLevelMeter(): LevelMeter {
  let context: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let data: Uint8Array<ArrayBuffer> | null = null;
  let imagining = false;
  let bump = 0;
  let smooth = 0;

  const disconnect = () => {
    source?.disconnect();
    source = null;
    analyser = null;
    data = null;
  };

  return {
    read() {
      let target = 0;
      if (analyser && data) {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const value of data) {
          const centred = (value - 128) / 128;
          sum += centred * centred;
        }
        // Speech sits around 0.02–0.2 RMS; scaled so a normal voice fills the waves.
        target = Math.min(1, Math.sqrt(sum / data.length) * 5);
      } else if (imagining) {
        const t = performance.now() / 1000;
        target = 0.35 + 0.25 * Math.abs(Math.sin(t * 7.3)) * Math.abs(Math.sin(t * 2.1 + 1)) + bump;
        bump *= 0.9;
      }
      // Rise fast, fall slowly, as voices look.
      smooth += (target - smooth) * (target > smooth ? 0.5 : 0.12);
      return Math.max(0, Math.min(1, smooth));
    },
    listen(stream) {
      disconnect();
      imagining = false;
      if (typeof AudioContext === "undefined") return;
      try {
        context ??= new AudioContext();
        void context.resume();
        analyser = context.createAnalyser();
        analyser.fftSize = 512;
        data = new Uint8Array(new ArrayBuffer(analyser.fftSize));
        source = context.createMediaStreamSource(stream);
        source.connect(analyser);
      } catch {
        disconnect();
      }
    },
    imagine(on) {
      if (on) disconnect();
      imagining = on;
    },
    word() {
      bump = Math.min(0.5, bump + 0.35);
    },
    stop() {
      disconnect();
      imagining = false;
    },
  };
}
