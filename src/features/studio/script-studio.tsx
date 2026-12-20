"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  AudioLines, Clock3, Download, FilePlus2, Library, Pause, Play, RotateCcw, Save,
  Square, TextQuote, Timer, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TEXT_MAX_LENGTH } from "@/features/text-to-speech/data/constants";
import { cn } from "@/lib/utils";
import { RecordingDesk } from "./recording-desk";
import { clock, estimate } from "./script";
import { Timing, VoiceSettings } from "./studio-settings";
import { Teleprompter } from "./teleprompter";
import { useSpeech } from "./use-speech";
import { type Preferences, type Script, useStudio } from "./use-studio";

const blank = { id: "", text: "", title: "" };
const page = "relative h-64 @md:h-48 w-full overflow-y-auto px-4 py-2 font-serif text-xl leading-relaxed wrap-anywhere whitespace-pre-wrap @md:px-6 @md:text-[22px] @md:leading-relaxed";

export function ScriptStudio({ scope, initialText }: { scope: string; initialText: string }) {
  const { scripts, saveScripts, settings, update: persist } = useStudio(scope);
  const [draft, setDraft] = useState({ ...blank, text: initialText });
  const { id, title, text } = draft;
  const [dirty, setDirty] = useState(false);
  const [panel, setPanel] = useState<"library" | "voice" | "timing" | "prompter" | null>(null);
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null);
  const { voices, voice, language, cue, toggle, stop, replay } = useSpeech(text, selection, settings);
  const stats = useMemo(() => estimate(text, language, settings.rate, settings.target),
    [text, language, settings.rate, settings.target]);
  const current = useRef<HTMLElement>(null);
  const empty = !text.trim();
  const prompter = panel === "prompter";

  useEffect(() => {
    const mark = current.current;
    const sheet = mark?.parentElement;
    if (mark && sheet) sheet.scrollTop = mark.offsetTop - sheet.clientHeight / 3;
  }, [cue]);

  function update(patch: Partial<Preferences>) {
    if (cue && !patch.target) stop();
    persist(patch);
  }

  function load(script: Script) {
    if (dirty && !window.confirm("Discard unsaved changes to this script?")) return;
    stop();
    setDraft(script);
    setDirty(false);
    setSelection(null);
    setPanel(null);
  }

  function save(copy = false) {
    if (empty) return;
    const next = {
      id: !copy && id ? id : crypto.randomUUID(),
      title: title.trim() || text.trim().split("\n")[0].slice(0, 56),
      text,
    };
    if (saveScripts([next, ...scripts.filter((script) => script.id !== next.id)])) {
      setDraft(next);
      setDirty(false);
      toast.success("Script saved in this browser.");
    }
  }

  function remove(script: Script) {
    if (!window.confirm(`Delete “${script.title}” from this browser?`)) return;
    if (saveScripts(scripts.filter((item) => item.id !== script.id)) && script.id === id) {
      setDraft({ ...draft, id: "" });
      setDirty(true);
    }
  }

  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    link.download = `${title.trim() || "script"}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.isComposing) return;
    if (event.key === "Escape") {
      stop();
      setPanel(null);
    } else if (event.ctrlKey || event.metaKey) {
      if (event.key === "Enter" && !prompter && !empty) {
        event.preventDefault();
        toggle();
      } else if (event.key.toLowerCase() === "s") {
        event.preventDefault();
        save();
      }
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <div className="@container space-y-5 text-[#172d35] accent-[#006e66]">
      {prompter ? (
        <Teleprompter text={text} seconds={stats.seconds} pace={stats.pace} exit={() => setPanel(null)} />
      ) : (
        <section aria-label="Script editor" className="overflow-hidden rounded-2xl border border-[#cadad5] bg-white shadow-[0_5px_18px_#172d3508]">
          <div className="flex items-center gap-1 border-b border-[#e1ebe7] px-2 py-3 @md:px-4">
            <Input value={title} maxLength={80} aria-label="Script title" placeholder="Untitled script"
              className="mr-auto h-9 truncate border-transparent px-2 font-semibold shadow-none placeholder:text-[#536c69] hover:border-[#cadad5] md:text-base"
              onChange={(event) => {
                setDraft({ ...draft, title: event.target.value });
                setDirty(true);
              }} />
            <Button variant="ghost" size="sm" aria-label="Script library" title="Script library"
              aria-expanded={panel === "library"} className="aria-expanded:bg-[#def1ec]"
              onClick={() => setPanel(panel === "library" ? null : "library")}>
              <Library /><span className="hidden @md:inline">Library</span>
            </Button>
            <Button variant="outline" size="sm" disabled={empty} onClick={() => save()}
              title="Save script (Ctrl or ⌘ + S)" aria-keyshortcuts="Control+S Meta+S">
              <Save />Save
            </Button>
            <Button size="icon-sm" variant="ghost" disabled={empty} onClick={download}
              title="Download .txt" aria-label="Download .txt"><Download /></Button>
          </div>

          {panel === "library" && (
            <section aria-label="Script library" className="space-y-2 border-b bg-[#f4f9f7] p-4 text-sm @md:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="mr-auto font-medium">Saved in this browser</h2>
                {id && <Button variant="ghost" size="sm" disabled={empty} onClick={() => save(true)}>Save a copy</Button>}
                <Button variant="outline" size="sm" onClick={() => load(blank)}><FilePlus2 />New script</Button>
              </div>
              {scripts.length === 0 && <p className="text-[#49636a]">Save a script to open it here next time.</p>}
              <ul className="max-h-56 divide-y overflow-y-auto">
                {scripts.map((script) => (
                  <li key={script.id} className="flex items-center gap-2">
                    <button className="min-w-0 flex-1 truncate py-2 text-left hover:underline" onClick={() => load(script)}>
                      {script.title}
                    </button>
                    <Button variant="ghost" size="icon" aria-label={`Delete ${script.title}`} onClick={() => remove(script)}>
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="pt-3">
            <Textarea aria-label="Text to read aloud" placeholder="Start writing or paste your script here…"
              className={cn(page, "field-sizing-fixed resize-y rounded-none border-0 shadow-none placeholder:text-[#627977] focus-visible:ring-inset focus-visible:ring-[#006e66]/30 md:text-xl", cue && "hidden")}
              value={text} maxLength={TEXT_MAX_LENGTH} dir="auto"
              onChange={(event) => {
                setDraft({ ...draft, text: event.target.value });
                setSelection(null);
                setDirty(true);
              }}
              onSelect={({ currentTarget: { selectionStart: start, selectionEnd: end } }) => {
                setSelection(text.slice(start, end).trim() ? { start, end } : null);
              }} />
            {cue && (
              <div className={page} dir="auto">
                {text.slice(0, cue.start)}
                <mark ref={current} className="rounded-sm bg-[#ffe1ad] text-inherit">{text.slice(cue.start, cue.end)}</mark>
                {text.slice(cue.end)}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-xs text-[#49636a] tabular-nums @md:px-6">
            <span>{stats.words} {stats.words === 1 ? "word" : "words"}</span>
            <span className="flex items-center gap-1"><Clock3 className="size-3.5" />{clock(stats.seconds)} est.</span>
            <span role="status" className="ml-auto">
              {cue ? `${cue.paused ? "Paused" : "Reading"} · ${cue.index + 1} of ${cue.count}` :
                `${text.length.toLocaleString("en")} / ${TEXT_MAX_LENGTH.toLocaleString("en")} characters`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 border-t border-[#d9e6e2] bg-[#f7faf9] p-3 @md:px-5 @md:py-4">
            <Button className="h-10 flex-1 bg-[#006e66] text-white hover:bg-[#00534d] @2xl:flex-none"
              onClick={toggle} disabled={empty} data-feature="speech" title="Play or pause (Ctrl or ⌘ + Enter)" aria-keyshortcuts="Control+Enter Meta+Enter">
              {cue && !cue.paused ? <><Pause fill="currentColor" />Pause</> :
                <><Play fill="currentColor" />{cue ? "Resume" : selection ? "Play selection" : "Play in browser"}</>}
            </Button>
            {cue && <Button variant="outline" onClick={stop} title="Stop (Esc)"><Square fill="currentColor" />Stop</Button>}
            <Button variant="ghost" size="icon" disabled={empty} onClick={replay} title="Replay" aria-label="Replay">
              <RotateCcw />
            </Button>
            <div className="mt-1 flex w-full flex-wrap items-center justify-between gap-1 [&_svg]:hidden @sm:[&_svg]:inline @2xl:mt-0 @2xl:ml-auto @2xl:w-auto">
              <Button variant="ghost" size="sm" aria-expanded={panel === "voice"} data-feature="voice" className="aria-expanded:bg-[#def1ec]"
                title={voice?.name ?? "Browser voice"} onClick={() => setPanel(panel === "voice" ? null : "voice")}>
                <AudioLines />Voice<span className="hidden @lg:inline">{settings.rate}×</span>
              </Button>
              <Button variant="ghost" size="sm" aria-expanded={panel === "timing"} data-feature="timing" className="aria-expanded:bg-[#def1ec]"
                onClick={() => setPanel(panel === "timing" ? null : "timing")}>
                <Timer />Timing
              </Button>
              <Button variant="ghost" size="sm" data-feature="teleprompter" disabled={!stats.words} onClick={() => {
                stop();
                setPanel("prompter");
              }}>
                <TextQuote />Teleprompter
              </Button>
            </div>
          </div>
          {(panel === "voice" || panel === "timing") && (
            <div className="border-t border-[#d9e6e2] p-4 text-sm @md:px-6">
              {panel === "voice" ? <VoiceSettings voices={voices} settings={settings} update={update} /> :
                <Timing settings={settings} update={update} stats={stats} />}
            </div>
          )}
        </section>
      )}
      <RecordingDesk />
    </div>
  );
}
