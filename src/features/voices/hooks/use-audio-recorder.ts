import { useState, useRef, useCallback, useEffect } from "react";
import type RecordRTCType from "recordrtc";
import WaveSurfer from "wavesurfer.js";
import RecordPlugin from "wavesurfer.js/dist/plugins/record.esm.js";

type Session = {
  stream?: MediaStream;
  recorder?: RecordRTCType;
  timer?: number;
};

function release(stream?: MediaStream) {
  stream?.getTracks().forEach((track) => track.stop());
}

export function useAudioRecorder(onRecorded?: (blob: Blob) => void) {
  const [status, setStatus] = useState<"idle" | "requesting" | "recording" | "finishing">("idle");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const session = useRef<Session | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isRecording = status === "recording";

  const cleanup = useCallback(() => {
    const active = session.current;
    session.current = null;
    clearInterval(active?.timer);
    release(active?.stream);
    active?.recorder?.destroy();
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
    if (!isRecording || !containerRef.current || !stream) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: "#006e66",
      height: 68,
      barWidth: 2,
      barGap: 2,
      barRadius: 1,
      cursorWidth: 0,
      barMinHeight: 2,
      barHeight: 2,
      normalize: true,
    });
    const record = ws.registerPlugin(RecordPlugin.create({ scrollingWaveform: true }));
    const handle = record.renderMicStream(stream);
    return () => {
      handle.onDestroy();
      ws.destroy();
    };
  }, [isRecording]);

  const stopRecording = useCallback((onBlob?: (blob: Blob) => void) => {
    const active = session.current;
    const recorder = active?.recorder;
    if (!active || !recorder || recorder.getState() !== "recording") return;
    clearInterval(active.timer);
    release(active.stream);
    active.stream = undefined;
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

  const startRecording = useCallback(async () => {
    if (session.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone recording needs a supported browser and a secure connection.");
      return;
    }

    const active: Session = {};
    session.current = active;
    setStatus("requesting");
    setError(null);
    setAudioBlob(null);
    setElapsedTime(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // A permission prompt can outlive its page or a cancelled request.
      if (session.current !== active) return release(stream);
      active.stream = stream;
      const { default: RecordRTC } = await import("recordrtc");
      if (session.current !== active) return;

      active.recorder = new RecordRTC(stream, {
        recorderType: RecordRTC.StereoAudioRecorder,
        mimeType: "audio/wav",
        numberOfAudioChannels: 1,
        // Preserve the voice upload format, but keep the native rate for local takes.
        desiredSampRate: onRecorded ? undefined : 44100,
        disableLogs: true,
      });
      active.recorder.startRecording();
      stream.getAudioTracks()[0].onended = () => {
        if (session.current === active) {
          stopRecording();
          setError("The microphone disconnected. Check your device before recording again.");
        }
      };
      setStatus("recording");
      const startTime = performance.now();
      active.timer = window.setInterval(() => {
        setElapsedTime((performance.now() - startTime) / 1000);
      }, 100);
    } catch (err) {
      if (session.current !== active) return;
      cleanup();
      setStatus("idle");
      setError(err instanceof DOMException && err.name === "NotAllowedError"
        ? "Microphone access denied. Allow microphone access in your browser settings and try again."
        : "Couldn’t start recording. Check that a microphone is connected and available.");
    }
  }, [cleanup, onRecorded, stopRecording]);

  return {
    status,
    isRecording,
    elapsedTime,
    audioBlob,
    containerRef,
    error,
    startRecording,
    stopRecording,
    resetRecording,
  };
}
