"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Repeat, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ClipSettings, readRecording } from "./recording-wav";

type Take = Awaited<ReturnType<typeof readRecording>>;
type Clip = ClipSettings & { blob: Blob };

export function ClipEditor({ take, clip, onApply, busy, player }: {
  take: Take;
  clip: Clip;
  onApply: (clip: Clip) => void;
  busy: boolean;
  player: RefObject<HTMLAudioElement | null>;
}) {
  const [analysis, setAnalysis] = useState<Awaited<ReturnType<Take["analyse"]>>>();
  const [settings, setSettings] = useState<ClipSettings>({ ...clip, end: Math.min(take.duration, clip.end) });
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [playing, setPlaying] = useState(false);
  const preview = useRef<HTMLAudioElement>(null);
  const request = useRef(0);
  const { start, end } = settings;
  const duration = take.duration;

  useEffect(() => {
    const audio = preview.current!;
    let active = true;
    take.analyse().then(data => { if (active) setAnalysis(data); })
      .catch(() => { if (active) setError("Waveform unavailable. Enter times below to trim."); });
    function pause() {
      request.current++;
      audio.pause();
    }
    window.addEventListener("resonance:audio", pause);
    return () => {
      active = false;
      window.removeEventListener("resonance:audio", pause);
      pause();
      URL.revokeObjectURL(audio.src);
    };
  }, [take]);

  function change(patch: Partial<ClipSettings>) {
    request.current++;
    preview.current?.pause();
    setError("");
    setSettings({ ...settings, ...patch });
  }

  async function render(loop: boolean) {
    if (busy || waiting) return;
    if (loop && playing) return preview.current?.pause();
    const id = ++request.current;
    setWaiting(true);
    setError("");
    try {
      player.current?.pause();
      const blob = await take.render(settings);
      if (id !== request.current) return;
      if (!loop) return onApply({ ...settings, blob });
      const audio = preview.current!;
      window.dispatchEvent(new CustomEvent("resonance:audio", { detail: "take" }));
      URL.revokeObjectURL(audio.src);
      audio.src = URL.createObjectURL(blob);
      await audio.play();
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") return;
      setError(cause instanceof RangeError ? "Choose an end time after the start." : "Unable to prepare the clip. Try a shorter selection.");
    } finally {
      setWaiting(false);
    }
  }

  const fields = ["start", "end"] as const;
  return (
    <fieldset disabled={busy || waiting} className="mt-3 min-w-0 space-y-3 rounded-lg bg-[#f4f9f7] p-3">
      <audio ref={preview} loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <div className="flex justify-between text-xs tabular-nums">
        <span>0 s</span><strong>{Math.max(0, end - start).toFixed(2)} s selected</strong><span>{duration.toFixed(2)} s</span>
      </div>
      <div className="relative mx-2 h-20 rounded bg-[#172d35]">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden className="size-full">
          {analysis && <path stroke="#9ae2d9" strokeWidth="1.4" d={Array.from(analysis.peaks, (v, i) => {
            const height = Math.max(1, 48 * v);
            return 'M' + (i * 1000 / analysis.peaks.length) + ' ' + (50 - height) + 'v' + (height * 2);
          }).join("")} />}
          <g fill="#081821" opacity=".76">
            <rect width={1000 * start / duration} height="100" />
            <rect x={1000 * end / duration} width={1000 * (1 - end / duration)} height="100" />
          </g>
        </svg>
        {fields.map(key => <input key={key} type="range" min="0" max={duration} step="any" value={settings[key]}
          aria-label={key === "start" ? "Drag start" : "Drag end"}
          aria-valuetext={settings[key].toFixed(3) + " seconds"}
          onChange={event => change({ [key]: key === "start" ? Math.min(end, event.target.valueAsNumber) : Math.max(start, event.target.valueAsNumber) })}
          className="pointer-events-none absolute -left-2 top-0 h-20 w-[calc(100%+1rem)] appearance-none bg-transparent focus-visible:z-10 [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-20 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-ew-resize [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-sm [&::-webkit-slider-thumb]:bg-[#ffd294] [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-20 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-ew-resize [&::-moz-range-thumb]:bg-[#ffd294]" />)}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        {fields.map(key => <label key={key} className="min-w-24 flex-1">
          {key === "start" ? "Start (s)" : "End (s)"}
          <Input type="number" name={key} min={0} max={Math.ceil(duration * 1000) / 1000} step="any"
            value={Number(settings[key].toFixed(3))} className="mt-1 bg-white tabular-nums"
            onChange={event => change({ [key]: Math.min(duration, Math.max(0, event.target.valueAsNumber || 0)) })} />
        </label>)}
        <Button variant="outline" size="sm" onClick={() => analysis?.edges ? change(analysis.edges) : setError("No audible signal found. Choose the edges manually.")}>
          Trim silence
        </Button>
      </div>
      <div className="flex flex-wrap gap-x-4">
        {(["normalize", "fadeIn", "fadeOut"] as const).map((key, i) =>
          <label key={key} className="flex min-h-9 items-center gap-2"><input type="checkbox" checked={!!settings[key]}
            onChange={event => change({ [key]: event.target.checked })} />{["Normalize", "Fade in", "Fade out"][i]}</label>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => void render(true)}>
          {playing ? <><Square />Stop loop</> : <><Repeat />Loop selection</>}
        </Button>
        <Button size="sm" onClick={() => void render(false)}>Apply trim</Button>
        {clip.blob !== take.blob && <Button size="sm" variant="ghost" onClick={() => onApply({ blob: take.blob, start: 0, end: duration })}>Restore original</Button>}
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </fieldset>
  );
}
