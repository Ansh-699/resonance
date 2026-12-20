"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Mic, Pause, Play, Scissors, Square, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAudioRecorder } from "@/features/voices/hooks/use-audio-recorder";
import { readRecording } from "./recording-wav";
import { clock } from "./script";

type Take = Awaited<ReturnType<typeof readRecording>> & { id: number };

function time(seconds: number) {
  const tenths = Math.round(seconds * 10);
  return `${clock(Math.floor(tenths / 10))}.${tenths % 10}`;
}

function TakeRow({ take, busy, remove }: { take: Take; busy: boolean; remove: () => void }) {
  const player = useRef<HTMLAudioElement>(null);
  const download = useRef<HTMLAnchorElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [editing, setEditing] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const fullEnd = Math.ceil(take.duration * 1000) / 1000;
  const original = { blob: take.blob, start: 0, end: fullEnd };
  const [clip, setClip] = useState(original);
  const duration = clip.end - clip.start;
  const name = `Take ${take.id}`;

  useEffect(() => {
    const audio = player.current!;
    const url = URL.createObjectURL(clip.blob);
    audio.src = url;
    download.current!.href = url;
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [clip.blob]);

  function update(next: typeof clip) {
    const audio = player.current!;
    audio.pause();
    audio.currentTime = 0;
    setPlaying(false);
    setPosition(0);
    setClip(next);
    setEditing(false);
    setInvalid(false);
  }

  return (
    <li className="space-y-3 py-3" aria-label={name}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <audio ref={player} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)}
          onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)} />
        <Button variant="ghost" size="icon" className="rounded-full bg-[#def1ec] text-[#006e66]"
          disabled={busy} aria-label={`${playing ? "Pause" : "Play"} ${name}`} onClick={() => {
            const audio = player.current!;
            if (!audio.paused) return audio.pause();
            window.dispatchEvent(new CustomEvent("resonance:audio", { detail: "take" }));
            audio.play().catch((error) => {
              if (error.name !== "AbortError") toast.error("Couldn’t play this take. Download the WAV to listen.");
            });
          }}>
          {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </Button>
        <span className="font-medium">{name}</span>
        <input type="range" min={0} max={duration} step="any" value={position}
          aria-label={`Seek ${name}`} className="h-9 min-w-8 flex-1"
          onChange={(event) => { player.current!.currentTime = event.target.valueAsNumber; }} />
        <span className="text-xs text-[#49636a] tabular-nums">
          {time(position)} / {time(duration)}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          <Button variant="ghost" size="sm" aria-expanded={editing} className="aria-expanded:bg-[#def1ec]"
            onClick={() => { setInvalid(false); setEditing(!editing); }}>
            <Scissors className="hidden @xs:block" />Trim
          </Button>
          <Button asChild variant="outline" size="sm">
            <a ref={download} data-feature="download" download={`take-${take.id}.wav`}><Download className="hidden @xs:block" />Download WAV</a>
          </Button>
          <Button variant="ghost" size="icon" aria-label={`Delete ${name}`} onClick={remove}>
            <Trash2 />
          </Button>
        </div>
      </div>
      {editing && (
        <form className="flex flex-wrap items-end gap-2 rounded-lg bg-[#f4f9f7] p-3" onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const start = Number(data.get("start"));
          const end = Number(data.get("end"));
          try {
            const blob = take.trim(start, Math.min(take.duration, end));
            update({ start, end, blob });
          } catch {
            setInvalid(true);
          }
        }}>
          <label className="min-w-20 flex-1">Start (s)
            <Input type="number" min={0} max={fullEnd} step="any" name="start" required
              defaultValue={clip.start} className="mt-1 bg-white" />
          </label>
          <label className="min-w-20 flex-1">End (s)
            <Input type="number" min={0} max={fullEnd} step="any" name="end" required
              defaultValue={clip.end} className="mt-1 bg-white" />
          </label>
          <Button className="bg-[#006e66] text-white hover:bg-[#00534d]">Apply trim</Button>
          {clip.blob !== take.blob && (
            <Button type="button" variant="outline" onClick={() => update(original)}>Restore original</Button>
          )}
          {invalid && <p role="alert" className="w-full text-destructive">Choose an end time after the start.</p>}
        </form>
      )}
    </li>
  );
}

export function RecordingDesk() {
  const [takes, setTakes] = useState<Take[]>([]);
  const nextId = useRef(1);
  const desk = useRef<HTMLElement>(null);
  const { status, isRecording, elapsedTime, containerRef, startRecording, stopRecording, resetRecording, error }
    = useAudioRecorder(async (blob) => {
      const id = nextId.current++;
      try {
        const take = await readRecording(blob);
        setTakes((previous) => [{ id, ...take }, ...previous]);
      } catch {
        toast.error("Couldn’t read the recorded audio. Try another take.");
      }
    });
  const busy = status !== "idle";

  useEffect(() => {
    function pause(event: Event) {
      if (busy && (event as CustomEvent).detail === "speech") event.preventDefault();
      desk.current?.querySelectorAll("audio").forEach((player) => player.pause());
    }
    window.addEventListener("resonance:audio", pause);
    return () => window.removeEventListener("resonance:audio", pause);
  }, [busy]);

  const unsaved = takes.length > 0 || isRecording || status === "finishing";
  useEffect(() => {
    if (!unsaved) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function leave(event: MouseEvent) {
      const link = event.target instanceof Element && event.target.closest("a[href]");
      if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.altKey || link.hasAttribute("download") || link.hasAttribute("target") ||
        link.getAttribute("href")?.startsWith("#")) return;
      if (!window.confirm("Leave the studio? Takes on this page will be lost.")) event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leave, true);
    };
  }, [unsaved]);

  return (
    <section aria-label="Voice takes" ref={desk}
      className="rounded-2xl border border-[#cadad5] bg-white px-4 py-4 text-sm @md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-40 flex-1">
          <h2 className="flex items-center gap-2 text-base font-semibold"><Mic className="size-4" />Voice takes</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#49636a]">
            Record your voice on this device. Download takes before leaving.
          </p>
        </div>
        {isRecording ? (
          <div className="flex items-center gap-3">
            <span className="font-medium text-[#a22536] tabular-nums">Recording {time(elapsedTime)}</span>
            <Button className="h-10 bg-[#a22536] text-white hover:bg-[#831d2b]" onClick={() => stopRecording()}>
              <Square fill="currentColor" />Stop recording
            </Button>
          </div>
        ) : status === "requesting" ? (
          <div className="flex items-center gap-2">
            <span role="status">Waiting for microphone…</span>
            <Button variant="outline" onClick={resetRecording}>Cancel</Button>
          </div>
        ) : (
          <Button variant="outline" className="h-10 border-[#cadad5]" data-feature="record" disabled={busy} onClick={() => {
            window.dispatchEvent(new CustomEvent("resonance:audio", { detail: "mic" }));
            void startRecording();
          }}>
            <span className="size-2.5 rounded-full bg-[#b3273b]" />
            {busy ? "Finishing…" : takes.length ? "Record another take" : "Record a take"}
          </Button>
        )}
      </div>
      {isRecording && <div ref={containerRef} className="mt-2 w-full" aria-hidden />}
      {error && <p role="alert" className="mt-2 text-destructive">{error}</p>}
      {takes.length > 0 && (
        <ul className="mt-3 divide-y divide-[#d9e6e2] border-t border-[#d9e6e2]">
          {takes.map((take) => (
            <TakeRow key={take.id} take={take} busy={busy} remove={() => {
              if (window.confirm(`Delete Take ${take.id} and its original recording?`)) {
                setTakes((previous) => previous.filter((item) => item.id !== take.id));
              }
            }} />
          ))}
        </ul>
      )}
    </section>
  );
}
