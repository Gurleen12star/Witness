/**
 * Talking with Witty. Two ways, chosen by what's available:
 *
 * - Azure GPT Realtime over WebRTC, when the API has it configured: speech in and speech out with
 *   one model, interruptions handled by the model's own voice detection.
 * - Otherwise the browser's own speech recognition (where it has one) and speech synthesis,
 *   around Witty's typed answers.
 *
 * Either way every word is also shown as a caption, and typing always works.
 */

export type VoiceLanguage = "en-IN" | "hi-IN";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult:
    | ((event: {
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

function recognitionClass(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const canListen = () => recognitionClass() !== null;
export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Listens once: interim words go to `onWords` as captions; resolves with what was said. */
export function listenOnce(
  language: VoiceLanguage,
  onWords: (words: string) => void,
): { done: Promise<string>; stop: () => void } {
  const Recognition = recognitionClass();
  if (!Recognition)
    return { done: Promise.reject(new Error("No speech recognition here")), stop: () => undefined };
  const recognition = new Recognition();
  recognition.lang = language;
  recognition.interimResults = true;
  recognition.continuous = false;
  let finalText = "";
  const done = new Promise<string>((resolve, reject) => {
    recognition.onresult = (event) => {
      let interim = "";
      finalText = "";
      for (const result of Array.from(event.results)) {
        const words = result[0]?.transcript ?? "";
        if (result.isFinal) finalText += words;
        else interim += words;
      }
      onWords((finalText + interim).trim());
    };
    recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") resolve(finalText.trim());
      else
        reject(
          new Error(
            event.error === "not-allowed"
              ? "The microphone is blocked for this site."
              : `Voice didn't work (${event.error}).`,
          ),
        );
    };
    recognition.onend = () => resolve(finalText.trim());
  });
  recognition.start();
  return { done, stop: () => recognition.stop() };
}

/** Speaks a reply; `onWord` follows along for captions. Speaking again or `stopSpeaking` interrupts. */
export function speak(
  text: string,
  language: VoiceLanguage,
  onEnd: () => void,
  onWord?: () => void,
) {
  if (!canSpeak()) {
    onEnd();
    return;
  }
  window.speechSynthesis.cancel();
  // Code in backticks is read as words, not symbols.
  const spoken = text.replace(/`([^`]+)`/g, "$1").replace(/[*_#>]/g, "");
  const utterance = new SpeechSynthesisUtterance(spoken);
  utterance.lang = language;
  utterance.rate = 1.02;
  const voice =
    window.speechSynthesis.getVoices().find((candidate) => candidate.lang === language) ??
    window.speechSynthesis
      .getVoices()
      .find((candidate) => candidate.lang.startsWith(language.slice(0, 2)));
  if (voice) utterance.voice = voice;
  utterance.onend = onEnd;
  if (onWord) utterance.onboundary = (event) => event.name === "word" && onWord();
  utterance.onerror = onEnd;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}

/* ------------------------------------------------------------------------- Realtime */

export type RealtimeEvents = {
  /** What the student said, once heard. */
  onStudent: (text: string) => void;
  /** Witty's words as it speaks them; `done` once the turn ends. */
  onWitty: (text: string, done: boolean) => void;
  onSpeaking: (speaking: boolean) => void;
  /** Witty wants to change a file (only offered where it may write). */
  onWrite: (file: string, content: string, summary: string) => void;
  onClosed: (reason: string | null) => void;
  /** The two voices as streams, so the waves can follow whoever is talking. */
  onAudio?: (microphone: MediaStream, witty: MediaStream | null) => void;
};

export type RealtimeCall = {
  /** Tells Witty what's on screen: code, cursor, results. */
  share: (workspace: string) => void;
  close: () => void;
};

/**
 * Connects to GPT Realtime with a client secret from the API. Audio flows over WebRTC; events
 * (captions, tool calls) over a data channel.
 */
export async function startRealtime(
  secret: string,
  callsUrl: string,
  events: RealtimeEvents,
): Promise<RealtimeCall> {
  const peer = new RTCPeerConnection();
  const audio = new Audio();
  audio.autoplay = true;
  let remote: MediaStream | null = null;
  const microphone = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true },
  });
  peer.ontrack = (event) => {
    remote = event.streams[0] ?? null;
    audio.srcObject = remote;
    events.onAudio?.(microphone, remote);
  };
  events.onAudio?.(microphone, null);
  for (const track of microphone.getTracks()) peer.addTrack(track, microphone);
  const channel = peer.createDataChannel("oai-events");
  let witty = "";
  let closed = false;

  const close = (reason: string | null) => {
    if (closed) return;
    closed = true;
    for (const track of microphone.getTracks()) track.stop();
    channel.close();
    peer.close();
    audio.srcObject = null;
    events.onClosed(reason);
  };

  channel.onmessage = (message) => {
    let event: {
      type?: string;
      delta?: string;
      transcript?: string;
      name?: string;
      arguments?: string;
      call_id?: string;
      error?: { message?: string };
    };
    try {
      event = JSON.parse(String(message.data)) as typeof event;
    } catch {
      return;
    }
    switch (event.type) {
      case "conversation.item.input_audio_transcription.completed":
        if (event.transcript?.trim()) events.onStudent(event.transcript.trim());
        break;
      case "input_audio_buffer.speech_started":
        // The student started talking: Witty stops, as a person would.
        events.onSpeaking(false);
        break;
      case "response.output_audio_transcript.delta":
        witty += event.delta ?? "";
        events.onSpeaking(true);
        events.onWitty(witty, false);
        break;
      case "response.output_audio_transcript.done":
        events.onWitty(event.transcript ?? witty, true);
        witty = "";
        break;
      case "response.done":
        events.onSpeaking(false);
        break;
      case "response.function_call_arguments.done":
        if (event.name === "write_code" && event.arguments) {
          try {
            const args = JSON.parse(event.arguments) as {
              file?: string;
              content?: string;
              summary?: string;
            };
            if (args.file && typeof args.content === "string")
              events.onWrite(args.file, args.content, args.summary ?? "");
          } catch {
            // A malformed call changes nothing.
          }
          channel.send(
            JSON.stringify({
              type: "conversation.item.create",
              item: { type: "function_call_output", call_id: event.call_id, output: "done" },
            }),
          );
          channel.send(JSON.stringify({ type: "response.create" }));
        }
        break;
      case "error":
        close(event.error?.message ?? "Voice stopped.");
        break;
    }
  };
  peer.onconnectionstatechange = () => {
    if (peer.connectionState === "failed" || peer.connectionState === "disconnected")
      close("The voice connection dropped.");
  };

  const offer = await peer.createOffer();
  await peer.setLocalDescription(offer);
  const response = await fetch(callsUrl, {
    method: "POST",
    body: offer.sdp ?? "",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/sdp" },
  });
  if (!response.ok) {
    close(null);
    throw new Error(`Voice couldn't connect (${response.status}).`);
  }
  await peer.setRemoteDescription({ type: "answer", sdp: await response.text() });

  return {
    share(workspace) {
      if (closed || channel.readyState !== "open") return;
      channel.send(
        JSON.stringify({
          type: "conversation.item.create",
          item: {
            type: "message",
            role: "user",
            content: [{ type: "input_text", text: `[workspace]\n${workspace}` }],
          },
        }),
      );
    },
    close: () => close(null),
  };
}
