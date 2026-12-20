import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { pronounce, readingQueue } from "./script";
import type { Preferences } from "./use-studio";

type Range = { start: number; end: number };
type Cue = Range & { index: number; count: number; paused: boolean };

export function voiceLanguage(lang: string) {
  try {
    return Intl.getCanonicalLocales(lang.replaceAll("_", "-"))[0] ?? "";
  } catch {
    return "";
  }
}

export function voiceKey(voice: SpeechSynthesisVoice) {
  return voice.voiceURI || `${voice.lang}:${voice.name}`;
}

function allowSpeech() {
  const allowed = window.dispatchEvent(new CustomEvent("resonance:audio", {
    detail: "speech", cancelable: true,
  }));
  if (!allowed) toast.error("Finish recording before playing your script.");
  return allowed;
}

export function useSpeech(text: string, selection: Range | null, settings: Preferences) {
  const [{ voices, supported }, setEngine] = useState<{ voices: SpeechSynthesisVoice[]; supported?: boolean }>({ voices: [] });
  const voice = voices.find((item) => voiceKey(item) === settings.voice);
  const [cue, setCue] = useState<Cue | null>(null);
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const language = voiceLanguage(voice?.lang || settings.language);

  function cancel() {
    if (!current.current) return;
    current.current = null;
    const synth = window.speechSynthesis;
    synth.cancel();
    if (synth.paused) synth.resume();
  }

  const stop = useCallback(() => {
    cancel();
    setCue(null);
  }, []);

  useEffect(() => {
    const synth = window.speechSynthesis;
    const refresh = () => setEngine({
      voices: synth?.getVoices?.() ?? [],
      supported: !!(synth && window.SpeechSynthesisUtterance),
    });
    const onAudio = (event: Event) => {
      if ((event as CustomEvent).detail !== "speech") stop();
    };
    window.addEventListener("resonance:audio", onAudio);
    refresh();
    synth?.addEventListener?.("voiceschanged", refresh);
    return () => {
      window.removeEventListener("resonance:audio", onAudio);
      synth?.removeEventListener?.("voiceschanged", refresh);
      cancel();
    };
  }, [stop]);

  function play(index = 0) {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) {
      toast.error("This browser doesn’t support speech playback.");
      return;
    }
    if (!allowSpeech()) return;
    stop();
    const queue = readingQueue(text, language, selection?.start, selection?.end);

    function speak(i: number) {
      const range = queue[i];
      if (!range) {
        setCue(null);
        return;
      }
      const phrase = text.slice(range.start, range.end);
      const speech = new SpeechSynthesisUtterance(pronounce(phrase, settings.dictionary));
      if (language) speech.lang = language;
      if (voice) speech.voice = voice;
      speech.rate = settings.rate;
      speech.pitch = settings.pitch;
      speech.onend = () => {
        if (current.current !== speech) return;
        current.current = null;
        speak(i + 1);
      };
      speech.onerror = ({ error }) => {
        if (current.current !== speech) return;
        current.current = null;
        setCue(null);
        if (error !== "canceled" && error !== "interrupted") {
          toast.error("Couldn’t read the script. Try another voice or install a system voice.");
        }
      };
      current.current = speech;
      setCue({ ...range, index: i, count: queue.length, paused: false });
      try {
        synth.speak(speech);
      } catch {
        stop();
        toast.error("Unable to play speech. Try another browser voice.");
      }
    }

    speak(index);
  }

  function toggle() {
    if (!cue) return play();
    const synth = window.speechSynthesis;
    if (cue.paused) {
      if (!current.current) return play(cue.index);
      if (!allowSpeech()) return;
      synth.resume();
    } else {
      synth.pause?.();
      // Some mobile engines can only restart the current sentence.
      if (!synth.paused) cancel();
    }
    setCue({ ...cue, paused: !cue.paused });
  }

  return { voices, voice, supported, language, cue, toggle, stop, replay: () => play() };
}
