import { useState, useRef, useCallback, useEffect } from "react";
import type RecordRTCType from "recordrtc";

type Session = {
  stream?: MediaStream;
  recorder?: RecordRTCType;
  timer?: number;
  onRecording?: (running: boolean) => void;
};

type CaptureOptions = {
  deviceId?: string;
  check?: boolean;
  countdown?: boolean;
  onRecording?: Session["onRecording"];
};

function release(stream?: MediaStream) {
  stream?.getTracks().forEach((track) => track.stop());
}

export function useAudioRecorder(onRecorded?: (blob: Blob) => void) {
  const [status, setStatus] = useState<"idle" | "requesting" | "checking" | "countdown" | "recording" | "finishing">("idle");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const [level, setLevel] = useState<{ db: number; warning: string } | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const session = useRef<Session | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isRecording = status === "recording";
  const localTake = !!onRecorded;
  const monitoring = status === "checking" || isRecording;

  const cleanup = useCallback(() => {
    const active = session.current;
    session.current = null;
    clearInterval(active?.timer);
    release(active?.stream);
    active?.recorder?.destroy();
    active?.onRecording?.(false);
  }, []);

  const resetRecording = useCallback(() => {
    cleanup();
    setStatus("idle");
    setElapsedTime(0);
    setAudioBlob(null);
    setError(null);
  }, [cleanup]);

  useEffect(() => {
    window.addEventListener("pagehide", resetRecording);
    return () => {
      window.removeEventListener("pagehide", resetRecording);
      cleanup();
    };
  }, [cleanup, resetRecording]);

  useEffect(() => {
    const stream = session.current?.stream;
    const container = containerRef.current;
    if (!monitoring || !container || !stream) return;

    let disposed = false;
    let disposeWave: (() => void) | undefined;
    void Promise.all([import("wavesurfer.js"), import("wavesurfer.js/dist/plugins/record.esm.js")])
      .then(([{ default: WaveSurfer }, { default: RecordPlugin }]) => {
        if (disposed) return;
        const ws = WaveSurfer.create({
          container, waveColor: "#006e66", height: 54, barWidth: 2, barGap: 2,
          barRadius: 1, cursorWidth: 0, barMinHeight: 2, barHeight: 2, normalize: true,
        });
        disposeWave = () => ws.destroy();
        const record = ws.registerPlugin(RecordPlugin.create({ scrollingWaveform: true }));
        const handle = record.renderMicStream(stream);
        disposeWave = () => { handle.onDestroy(); ws.destroy(); };
      }).catch(() => { /* Recording and the level meter can run without the waveform. */ });
    return () => { disposed = true; disposeWave?.(); };
  }, [monitoring]);

  useEffect(() => {
    const stream = session.current?.stream;
    if (!monitoring || !stream || !window.AudioContext || !localTake) return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 4096;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let lastSound = performance.now();
    let clippedUntil = 0;
    const meter = window.setInterval(() => {
      if (context.state !== "running") return;
      analyser.getFloatTimeDomainData(samples);
      let peak = 0;
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
      const db = Math.max(-60, Math.round(20 * Math.log10(peak)));
      const now = performance.now();
      if (db > -50) lastSound = now;
      if (peak >= 0.99) clippedUntil = now + 1200;
      setLevel({
        db, warning: now < clippedUntil ? "Clipping — lower the input level" :
          now - lastSound > 2000 ? "Very quiet — check your input" : "",
      });
    }, 75);
    return () => { clearInterval(meter); void context.close(); };
  }, [monitoring, localTake]);

  const stopRecording = useCallback((onBlob?: (blob: Blob) => void) => {
    const active = session.current;
    const recorder = active?.recorder;
    if (!active || !recorder || recorder.getState() !== "recording") return;
    clearInterval(active.timer);
    release(active.stream);
    active.stream = undefined;
    active.onRecording?.(false);
    active.onRecording = undefined;
    setStatus("finishing");

    try {
      recorder.stopRecording((url?: string) => {
        if (url) URL.revokeObjectURL(url);
        if (session.current !== active) return;
        const blob = recorder.getBlob();
        cleanup();
        setStatus("idle");
        if (blob.size <= 44) {
          setError("No audio was captured. Try recording a longer take.");
          return;
        }
        if (!onRecorded) setAudioBlob(blob);
        (onBlob ?? onRecorded)?.(blob);
      });
    } catch {
      cleanup();
      setStatus("idle");
      setError("Couldn’t finish this recording. Try another take.");
    }
  }, [cleanup, onRecorded]);

  const startCapture = useCallback(async (options: CaptureOptions = {}) => {
    if (session.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone recording needs a supported browser and a secure connection.");
      return;
    }

    const active: Session = {};
    session.current = active;
    setStatus("requesting");
    setError(null);
    setLevel(null);
    setAudioBlob(null);
    setElapsedTime(0);

    function fail(err: unknown) {
      if (session.current !== active) return;
      cleanup();
      setStatus("idle");
      setError(err instanceof DOMException && err.name === "NotAllowedError"
        ? "Microphone access denied. Allow microphone access in your browser settings and try again."
        : "Couldn’t start recording. Check that a microphone is connected and available.");
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: options.deviceId ? { deviceId: { exact: options.deviceId } } : true,
      });
      // A permission prompt can outlive its page or a cancelled request.
      if (session.current !== active) return release(stream);
      active.stream = stream;
      stream.getAudioTracks()[0].onended = () => {
        if (session.current !== active) return;
        if (active.recorder?.getState() === "recording") stopRecording();
        else resetRecording();
        setError("The microphone disconnected. Check your device before recording again.");
      };
      if (options.check) {
        setStatus("checking");
        return;
      }

      const { default: RecordRTC } = await import("recordrtc");
      if (session.current !== active) return;
      function begin() {
        if (session.current !== active) return;
        try {
          active.recorder = new RecordRTC(stream, {
            recorderType: RecordRTC.StereoAudioRecorder,
            mimeType: "audio/wav",
            numberOfAudioChannels: 1,
            // Preserve the voice upload format, but keep the native rate for local takes.
            desiredSampRate: onRecorded ? undefined : 44100,
            disableLogs: true,
          });
          active.recorder.startRecording();
          active.onRecording = options.onRecording;
          active.onRecording?.(true);
          setStatus("recording");
          const startTime = performance.now();
          active.timer = window.setInterval(() => {
            setElapsedTime((performance.now() - startTime) / 1000);
          }, 100);
        } catch (err) { fail(err); }
      }
      if (!options.countdown) return begin();
      setStatus("countdown");
      let remaining = 3;
      setCountdown(remaining);
      active.timer = window.setInterval(() => {
        if (--remaining) return setCountdown(remaining);
        clearInterval(active.timer);
        begin();
      }, 1000);
    } catch (err) { fail(err); }
  }, [cleanup, onRecorded, resetRecording, stopRecording]);

  return {
    status,
    isRecording,
    elapsedTime,
    countdown,
    level,
    audioBlob,
    containerRef,
    error,
    startRecording: useCallback(() => startCapture(), [startCapture]),
    startCapture,
    stopRecording,
    resetRecording,
  };
}
