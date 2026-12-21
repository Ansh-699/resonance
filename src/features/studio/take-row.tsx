import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Download, Flag, Pause, Pencil, Play, Scissors, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clock, downloadText } from "./script";
import { audacityLabels, MAX_NOTE_LENGTH, MAX_TAKE_NOTES, noteOffset, type Take } from "./take-store";

const ClipEditor = dynamic(() => import("./clip-editor").then(module => module.ClipEditor), {
  loading: () => <p role="status">Opening waveform…</p>,
});

export function time(seconds: number) {
  const tenths = Math.round(seconds * 10);
  return `${clock(Math.floor(tenths / 10))}.${tenths % 10}`;
}

type Props = {
  take: Take;
  busy: boolean;
  remove: () => void;
  save: (take: Take, keep?: boolean) => void;
  compare: () => void;
  selected: boolean;
  full: boolean;
  onPace: (wpm: number) => void;
};

export function TakeRow({ take, busy, remove, save, compare, selected, full, onPace }: Props) {
  const player = useRef<HTMLAudioElement>(null);
  const download = useRef<HTMLAnchorElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [editing, setEditing] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteIndex, setNoteIndex] = useState<number>();
  const [text, setText] = useState("");
  const noteInput = useRef<HTMLInputElement>(null);
  const { clip, notes } = take;
  const atLimit = noteIndex === undefined && notes.length >= MAX_TAKE_NOTES;
  const duration = clip.end - clip.start;
  const delta = Math.round((duration - take.target) * 10) / 10;
  const name = `Take ${take.number}`;
  const pace = Math.round(take.words * 60 / duration);

  function seek(seconds: number) {
    player.current!.currentTime = seconds;
    setPosition(seconds);
  }

  function resetNote() {
    setNoteIndex(undefined);
    setText("");
  }

  function saveNote() {
    if (busy || atLimit || !text.trim()) return;
    const next = [...notes];
    if (noteIndex === undefined) {
      const at = Math.min(clip.end, take.recording.duration, clip.start + player.current!.currentTime);
      next.push({ at, text: text.trim() });
      next.sort((a, b) => a.at - b.at);
    } else {
      next[noteIndex] = { ...notes[noteIndex], text: text.trim() };
    }
    save({ ...take, notes: next });
    resetNote();
  }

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

  return (
    <li aria-label={name} className={`min-w-0 space-y-2 border-t border-[#d9e6e2] py-3 ${selected ? "bg-[#f4f9f7] px-3" : "@2xl:col-span-2"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="icon-sm" aria-pressed={take.favorite}
          aria-label={`Favorite ${name}`} title="Favorite" disabled={busy}
          onClick={() => save({ ...take, favorite: !take.favorite })}>
          <Star className={take.favorite ? "fill-[#ffd678] text-[#855211]" : "text-[#49636a]"} />
        </Button>
        <span className="font-semibold">{name}</span>
        <span className="min-w-0 flex-1 truncate text-xs text-[#49636a]" title={take.title}>{take.title}</span>
        <Button variant="ghost" size="sm" aria-pressed={selected} className="aria-pressed:bg-[#def1ec]"
          onClick={compare} disabled={!selected && full}>Compare</Button>
        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${name}`} disabled={busy} onClick={remove}>
          <Trash2 />
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <audio preload="none" ref={player} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)}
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
        <input type="range" min={0} max={duration} step="any" value={position}
          aria-label={`Seek ${name}`} className="h-9 min-w-8 flex-1"
          onChange={(event) => seek(event.target.valueAsNumber)} />
        <span className="text-xs text-[#49636a] tabular-nums">
          {time(position)} / {time(duration)}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#49636a] tabular-nums">
        <span>{delta === 0 ? "On target" : `${Math.abs(delta)}s ${delta > 0 ? "over" : "under"}`} · {clock(take.target)} target</span>
        <Button variant="ghost" size="sm" aria-label={`Notes for ${name}`} aria-expanded={notesOpen}
          className="aria-expanded:bg-[#def1ec]" onClick={() => setNotesOpen(!notesOpen)}>
          <Flag />Notes{notes.length > 0 && ` (${notes.length})`}
        </Button>
        {pace >= 40 && pace <= 400 && (
          <button disabled={busy} className="min-h-8 font-medium text-[#006e66] underline underline-offset-4"
            onClick={() => {
              if (window.confirm(`Did you read all ${take.words} words in this clip? Use ${pace} words per minute for future timing estimates?`)) {
                onPace(pace);
              }
            }}>
            Use my pace ({pace} wpm)
          </button>
        )}
      </div>
      {notesOpen && <div className="space-y-2 rounded-lg bg-[#f4f9f7] p-2">
        <form className="flex items-center gap-1" onSubmit={event => { event.preventDefault(); saveNote(); }}>
          <Input ref={noteInput} aria-label={`Note for ${name}`} dir="auto" className="flex-1 bg-white"
            placeholder={atLimit ? "Note limit reached" : `Note at ${time(position)}`}
            value={text} maxLength={MAX_NOTE_LENGTH} disabled={busy} readOnly={atLimit}
            onFocus={() => player.current?.pause()} onChange={event => setText(event.target.value)} />
          <Button size="sm" disabled={busy || atLimit || !text.trim()}>
            {noteIndex === undefined ? "Add note" : "Save note"}
          </Button>
          {noteIndex !== undefined && <Button type="button" size="sm" variant="ghost" onClick={resetNote}>Cancel</Button>}
        </form>
        {notes.length > 0 && <ul className="max-h-52 divide-y overflow-y-auto" aria-label={`Notes on ${name}`}>
          {notes.map((note, index) => {
            const offset = noteOffset(note.at, clip);
            return <li key={index} className="flex items-center gap-1 py-1">
              <Button size="sm" variant="link" className="px-1 tabular-nums" disabled={busy || offset === null}
                aria-label={`Jump to note ${index + 1}`} aria-description={offset === null ? "Outside trim" : time(offset)}
                onClick={() => offset !== null && seek(offset)}>
                {offset === null ? "Outside trim" : time(offset)}
              </Button>
              <span dir="auto" className="min-w-0 flex-1 wrap-anywhere">{note.text}</span>
              <Button variant="ghost" size="icon-sm" aria-label={`Edit note ${index + 1}`}
                disabled={busy || noteIndex !== undefined || !!text} onClick={() => {
                  setNoteIndex(index);
                  setText(note.text);
                  noteInput.current?.focus();
                }}><Pencil /></Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Delete note ${index + 1}`}
                disabled={busy || noteIndex !== undefined} onClick={() => {
                  if (window.confirm(`Delete “${note.text}”?`)) save({ ...take, notes: notes.filter(item => item !== note) });
                }}><Trash2 /></Button>
            </li>;
          })}
        </ul>}
        {notes.length > 0 && <div className="flex flex-wrap items-center justify-between gap-x-2 border-t pt-1">
          <span className="text-xs text-[#49636a]">Audacity labels for this clip</span>
          <Button size="sm" variant="link" className="px-1"
            disabled={busy || !notes.some(note => noteOffset(note.at, clip) !== null)}
            onClick={() => downloadText(`take-${take.number}-labels`, audacityLabels(take))}>
            <Download />Download labels
          </Button>
        </div>}
      </div>}
      <div className="flex flex-wrap items-center gap-1">
        {take.revision && !take.dirty ?
          <span className="mr-auto text-xs text-[#006e66]">Kept on device</span> :
          <Button variant="outline" className="mr-auto" size="sm" disabled={busy}
            onClick={() => save(take, true)}>{take.dirty ? "Retry save" : "Keep on device"}</Button>}
        <Button variant="ghost" size="sm" disabled={busy} aria-expanded={editing} className="aria-expanded:bg-[#def1ec]"
          onClick={() => setEditing(!editing)}>
          <Scissors className="hidden @xs:block" />Trim
        </Button>
        <Button asChild variant="outline" size="sm">
          <a ref={download} data-feature="download" download={`take-${take.number}.wav`}><Download className="hidden @xs:block" />Download WAV</a>
        </Button>
      </div>
      {editing && <ClipEditor take={take.recording} clip={clip} player={player} busy={busy} onApply={(next) => {
        player.current?.pause();
        setPlaying(false);
        setPosition(0);
        setEditing(false);
        save({ ...take, clip: next });
      }} />}
    </li>
  );
}
