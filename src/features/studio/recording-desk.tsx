"use client";

import { useEffect, useRef, useState } from "react";
import { Flag, Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { useAudioRecorder } from "@/features/voices/hooks/use-audio-recorder";
import { formatFileSize } from "@/lib/utils";
import { readRecording } from "./recording-wav";
import { estimate } from "./script";
import { TakeRow, time } from "./take-row";
import { changeTakes, loadTakes, MAX_TAKE_NOTES, type Take } from "./take-store";

type Props = {
  scope: string;
  script: { id: string; title: string; text: string };
  target: number;
  onPace: (wpm: number) => void;
  keepScript: (id: string) => void;
  prompter: boolean;
  onScroll: (running: boolean) => void;
};

function Microphone({ script, target, onScroll, prompter, onBusy, onTake, disabled, hasTakes }: Pick<Props, "script" | "target" | "onScroll" | "prompter"> & {
  onBusy: (busy: boolean) => void;
  onTake: (take: Omit<Take, "number">) => void;
  disabled: boolean;
  hasTakes: boolean;
}) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [delay, setDelay] = useState(false);
  const [markCount, setMarkCount] = useState(0);
  const source = useRef({ script, target, marks: [] as number[] });
  const { status, isRecording, elapsedTime, containerRef, startCapture, stopRecording, resetRecording, error, countdown, level }
    = useAudioRecorder(async (blob) => {
      const captured = source.current;
      try {
        const recording = await readRecording(blob);
        const { id, title, text } = captured.script;
        onTake({
          id: crypto.randomUUID(), created: Date.now(), recording, revision: 0, favorite: false,
          project: id, title: title.trim() || text.trim().split("\n")[0].slice(0, 56) || "Untitled script",
          words: estimate(text, "", 1, captured.target).words, target: captured.target,
          notes: captured.marks.map((at, index) => ({
            at: Math.min(at, recording.duration), text: `Mark ${index + 1}`,
          })),
          clip: { blob, start: 0, end: recording.duration },
        });
      } catch {
        toast.error("Couldn’t read the recorded audio. Try another take.");
      }
    });
  const busy = status !== "idle";
  const checking = status === "checking";
  const monitoring = checking || isRecording;
  useEffect(() => { onBusy(busy); }, [busy, onBusy]);

  useEffect(() => {
    const media = navigator.mediaDevices;
    if (!media?.enumerateDevices) return;
    let active = true;
    async function list() {
      try {
        const inputs = (await media.enumerateDevices())
          .filter(d => d.kind === "audioinput" && d.deviceId && d.deviceId !== "default");
        if (!active) return;
        setDevices(inputs);
        setDeviceId(previous => inputs.some(d => d.deviceId === previous) ? previous : "");
      } catch { /* Browsers may only allow the system default. */ }
    }
    void list();
    media.addEventListener?.("devicechange", list);
    return () => { active = false; media.removeEventListener?.("devicechange", list); };
  }, [monitoring]);

  function start(check: boolean) {
    window.dispatchEvent(new CustomEvent("resonance:audio", { detail: "mic" }));
    setMarkCount(0);
    source.current = { script, target, marks: [] };
    if (prompter) onScroll(false);
    void startCapture({ deviceId, check, countdown: prompter || delay, onRecording: prompter ? onScroll : undefined });
  }

  return (
    <div className="sticky top-0 z-10 -mx-1 rounded-lg bg-white px-1 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold data-[recording=true]:@max-md:sr-only"
          data-recording={isRecording}><Mic className="size-4" />Voice takes</h2>
        {isRecording ? (
          <div className="flex flex-wrap items-center gap-2 @max-md:w-full">
            <span className="mr-auto font-medium text-[#a22536] tabular-nums">
              <span className="inline-block size-2 rounded-full bg-[#b3273b] @md:hidden" aria-hidden /> <span className="@max-md:sr-only">Recording </span>{time(elapsedTime)}
            </span>
            <Button variant="outline" className="h-10" aria-label="Mark moment" disabled={markCount >= MAX_TAKE_NOTES}
              onClick={() => setMarkCount(source.current.marks.push(elapsedTime))}>
              <Flag />Mark <span aria-live="polite">{markCount || ""}</span>
            </Button>
            <Button className="h-10 bg-[#a22536] text-white hover:bg-[#831d2b]" aria-label="Stop recording" onClick={() => stopRecording()}>
              <Square fill="currentColor" /><span>Stop<span className="@max-md:hidden"> recording</span></span>
            </Button>
          </div>
        ) : status === "finishing" ? <p role="status">Finishing…</p> : busy ? (
          <div className="flex items-center gap-2">
            <span role="status">{checking ? "Speak to check levels" : status === "countdown" ? `Recording in ${countdown}…` : "Waiting for microphone…"}</span>
            <Button variant="outline" onClick={resetRecording}>{checking ? "End check" : "Cancel"}</Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {!prompter && <Button variant="ghost" className="text-[#006e66]" onClick={() => start(true)}>Check mic</Button>}
            <Button variant="outline" className="h-10 border-[#cadad5]" data-feature="record" disabled={disabled} onClick={() => start(false)}>
              <span className="size-2.5 rounded-full bg-[#b3273b]" />
              {hasTakes ? "Record another take" : "Record a take"}
            </Button>
          </div>
        )}
      </div>
      {!busy && (prompter ?
        <p className="mt-1 text-xs text-[#49636a]">Recording and scrolling start together after 3 seconds.</p> :
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#49636a] [&>div]:max-w-full">
          <NativeSelect aria-label="Microphone input" size="sm" className="max-w-full truncate" value={deviceId}
            onChange={event => setDeviceId(event.target.value)}>
            <option value="">Default microphone</option>
            {devices.map((input, i) => <option key={input.deviceId} value={input.deviceId}>{input.label || `Input ${i + 1}`}</option>)}
          </NativeSelect>
          <label className="flex min-h-9 items-center gap-2"><input type="checkbox" checked={delay}
            onChange={event => setDelay(event.target.checked)} />3 second countdown</label>
        </div>
      )}
      {monitoring && <>
        <div ref={containerRef} className={prompter ? "hidden" : "mt-2 w-full"} aria-hidden />
        {level && <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
          <meter aria-label="Input level in decibels" min={-60} max={0} low={-50} high={-3} optimum={-12}
            value={level.db} className="h-4 min-w-12 flex-1" />
          <span>{level.db} dB</span>
          <span role="status" className="text-[#a22536]">{level.warning}</span>
        </div>}
      </>}
      {error && <p role="alert" className="mt-2 text-destructive">{error}</p>}
    </div>
  );
}

export function RecordingDesk({ scope, script, target, onPace, prompter, onScroll, keepScript }: Props) {
  const [takes, setTakes] = useState<Take[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState("");
  const [unreadable, setUnreadable] = useState(0);
  const nextNumber = useRef(1);
  const desk = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    loadTakes(scope).then(({ takes, unreadable }) => {
      if (!active) return;
      setTakes(takes);
      setUnreadable(unreadable);
      nextNumber.current = takes.reduce((n, take) => Math.max(n, take.number + 1), 1);
    }).catch(() => {
      if (active) setStorageError("Device storage unavailable. Download takes before leaving.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [scope]);

  useEffect(() => {
    function pause(event: Event) {
      if (busy && (event as CustomEvent).detail === "speech") event.preventDefault();
      desk.current?.querySelectorAll("audio").forEach((player) => player.pause());
    }
    window.addEventListener("resonance:audio", pause);
    return () => window.removeEventListener("resonance:audio", pause);
  }, [busy]);

  const unsaved = takes.some(take => !take.revision || take.dirty) || busy || saving;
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
      if (!window.confirm("Leave the studio? Unsaved recordings and edits will be lost.")) event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leave, true);
    };
  }, [unsaved]);

  function update(take: Take) {
    if (filter === "favorites" && !take.favorite) setSelected(ids => ids.filter(id => id !== take.id));
    setTakes(items => items.map(item => item.id === take.id ? take : item));
  }

  async function save(take: Take, keep = false) {
    if (!keep && !take.revision) return update(take);
    setSaving(true);
    try {
      await changeTakes(scope, "save", take);
      if (keep) keepScript(take.project);
      update({ ...take, revision: take.revision + 1, dirty: false });
      setStorageError("");
    } catch (reason) {
      update({ ...take, dirty: true });
      setStorageError(reason instanceof Error && !(reason instanceof DOMException) ? reason.message :
        "Couldn’t keep this take. Check storage space or download the WAV before leaving.");
    } finally { setSaving(false); }
  }

  async function remove(take?: Take) {
    const prompt = take ? `Delete Take ${take.number} and its original recording?` :
      "Delete all kept recordings for this workspace from this browser? Download any you need first.";
    if (!window.confirm(prompt)) return;
    setSaving(true);
    try {
      if (!take) {
        await changeTakes(scope, "clear");
        setTakes(items => items.filter(item => !item.revision));
        setUnreadable(0);
      } else {
        if (take.revision) await changeTakes(scope, "delete", take);
        setTakes(items => items.filter(item => item.id !== take.id));
      }
      setSelected([]);
      setFilter("");
      setStorageError("");
    } catch {
      setStorageError("Couldn’t delete the recording. Download unsaved takes, reload and try again.");
    } finally { setSaving(false); }
  }

  const projects = new Map<string, string>();
  for (const take of takes) {
    if (!projects.has(take.project)) projects.set(take.project, take.title);
  }
  if (projects.has(script.id)) projects.set(script.id, script.title || "Current script");
  const filtered = filter === "favorites" ? takes.filter(take => take.favorite) :
    filter ? takes.filter(take => take.project === filter) : takes;
  const visible = filtered.filter(take => selected.includes(take.id))
    .concat(filtered.filter(take => !selected.includes(take.id)));
  const bytes = takes.reduce((total, take) => total + (take.revision ?
    take.recording.blob.size + (take.clip.blob === take.recording.blob ? 0 : take.clip.blob.size) : 0), 0);

  return (
    <section aria-label="Voice takes" ref={desk}
      className="rounded-2xl border border-[#cadad5] bg-white px-4 py-2 text-sm @md:px-6">
      <Microphone script={script} target={target} prompter={prompter} onScroll={onScroll}
        onBusy={setBusy} disabled={loading || saving} hasTakes={!!takes.length}
        onTake={data => {
          const take = { ...data, number: nextNumber.current++ };
          setTakes(items => [take, ...items]);
          setSelected([]);
          setFilter("");
        }} />
      {prompter && !busy && takes.length > 0 && <p role="status" className="pb-1 text-xs text-[#49636a]">
        Take {takes[0].number} ready. Exit the teleprompter to edit, keep or download it.
      </p>}
      {!!storageError && <p role="alert" className="py-2 text-destructive">{storageError}</p>}
      {!prompter && <>
        <p className="pb-2 text-xs leading-relaxed text-[#49636a]">
          Download or keep takes before leaving. Kept takes and future edits stay in this browser.
          {scope === "guest" && " Anyone using this browser profile can access guest recordings."}
        </p>
        {unreadable > 0 && <p role="alert">{unreadable} recordings couldn’t be opened.</p>}
        {(takes.length > 0 || unreadable > 0) && (
          <div className="flex flex-wrap items-center gap-2 py-2 text-xs text-[#49636a] [&>div]:max-w-full">
            <NativeSelect aria-label="Filter takes" size="sm" className="max-w-full truncate" value={filter}
              onChange={event => { setFilter(event.target.value); setSelected([]); }}>
              <option value="">All scripts ({takes.length})</option>
              <option value="favorites">Favorites</option>
              {Array.from(projects, ([id, title]) => <option key={id} value={id}>{title}</option>)}
            </NativeSelect>
            <span className="ml-auto">{formatFileSize(bytes)} kept</span>
            {(bytes > 0 || unreadable > 0) && <Button variant="ghost" size="sm" disabled={busy || saving}
              onClick={() => void remove()}>Clear kept takes</Button>}
          </div>
        )}
        {selected.length > 0 && <p className="pb-2 text-xs text-[#49636a]">
          {selected.length === 1 ? "Choose a second take to compare." : "Play each take in turn. Unselect one to compare another."}
        </p>}
        {filter && !visible.length && <p className="pb-2">No takes match this filter.</p>}
        <ul className="grid grid-cols-1 gap-x-3 @2xl:grid-cols-2">
          {visible.map(take => <TakeRow key={take.id} take={take} busy={busy || saving} onPace={onPace}
            selected={selected.includes(take.id)} full={selected.length === 2} save={save}
            compare={() => setSelected(ids => ids.includes(take.id) ? ids.filter(id => id !== take.id) : [...ids, take.id])}
            remove={() => void remove(take)} />)}
        </ul>
      </>}
    </section>
  );
}
