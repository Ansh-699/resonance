"use client";

import { toast } from "sonner";
import { useCallback, useEffect, useRef, useState } from "react";

type Source = string | File;

export function useAudioPlayback(src: Source | null = null) {
  const player = useRef<HTMLAudioElement | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [isPlaying, setPlaying] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const pause = useCallback(() => player.current?.pause(), []);

  useEffect(() => {
    window.addEventListener("resonance:audio", pause);
    return () => {
      window.removeEventListener("resonance:audio", pause);
      const audio = player.current;
      if (!audio) return;
      audio.pause();
      if (audio.src.startsWith("blob:")) URL.revokeObjectURL(audio.src);
      audio.removeAttribute("src");
      audio.load();
      player.current = null;
    };
  }, [pause, src]);

  function toggleSource(next: Source) {
    const audio = (player.current ??= new Audio());
    if (source === next && !audio.paused) return audio.pause();

    window.dispatchEvent(new CustomEvent("resonance:audio", { detail: "sample" }));
    if (source !== next || !audio.src || audio.error) {
      if (audio.src.startsWith("blob:")) URL.revokeObjectURL(audio.src);
      audio.src = typeof next === "string" ? next : URL.createObjectURL(next);
      setSource(next);
    }

    setLoading(true);
    setPlaying(false);
    audio.onplaying = () => {
      setPlaying(true);
      setLoading(false);
    };
    audio.onpause = audio.onended = () => {
      if (audio.paused) {
        setPlaying(false);
        setLoading(false);
      }
    };
    const url = audio.src;
    audio.play().catch((error) => {
      if (error.name === "AbortError" || audio !== player.current || audio.src !== url) return;
      setLoading(false);
      setPlaying(false);
      toast.error("Couldn’t play the recording. Try again.");
    });
  }

  function togglePlay() {
    if (src) toggleSource(src);
  }

  return { source, isPlaying, isLoading, togglePlay, toggleSource, pause };
}
