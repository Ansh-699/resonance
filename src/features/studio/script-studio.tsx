"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  AudioLines, Clock3, Download, FilePlus2, Library, Moon, Pause, Play, RotateCcw, Save, Sun,
  Square, TextQuote, Timer, Trash2,
} from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TEXT_MAX_LENGTH } from "@/features/text-to-speech/data/constants";
import { cn } from "@/lib/utils";
import { RecordingDesk } from "./recording-desk";
import { clock, estimate } from "./script";
import { ScriptSources } from "./script-sources";
import { Timing, VoiceSettings } from "./studio-settings";
import { StudioTour } from "./studio-tour";
import { Teleprompter } from "./teleprompter";
import { useSpeech } from "./use-speech";
import { type Preferences, type Script, useStored, useStudio } from "./use-studio";

const darkPreference = z.boolean();
const page = "relative h-64 @md:h-48 w-full overflow-y-auto px-4 py-2 font-serif text-xl leading-relaxed wrap-anywhere whitespace-pre-wrap @md:px-6 @md:text-[22px] @md:leading-relaxed";

export function ScriptStudio({ scope, initialText }: { scope: string; initialText: string }) {
  const {
    scripts, saveScripts, settings, update: persist, draft, edit, dirty, conflict, unsafe,
    bytes, guest, reload, clearScripts, keepScript,
  } = useStudio(scope, initialText);
  const { id, title, text } = draft;
  const [savedDark, setDark] = useStored("resonance:dark", darkPreference, false);
  const [temporaryDark, setTemporaryDark] = useState<boolean>();
  const dark = temporaryDark ?? savedDark;
  const [dismissed, setDismissed] = useState(false);
  const [panel, setPanel] = useState<"library" | "voice" | "timing" | "prompter" | null>(null);
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null);
  const { voices, voice, supported, language, cue, toggle, stop, replay } = useSpeech(text, selection, settings);
  const stats = useMemo(() => estimate(text, language, settings.rate, settings.target, settings.pace),
    [text, language, settings.rate, settings.target, settings.pace]);
  const current = useRef<HTMLElement>(null);
  const empty = !text.trim();
  const prompter = panel === "prompter";
  const stage = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [running, setRunning] = useState(false);
  const [session, setSession] = useState(0);

  const syncScroll = useCallback((active: boolean) => {
    if (active) setSession((previous) => previous + 1);
    setRunning(active);
  }, []);

  function toggleSize() {
    if (expanded) {
      if (document.fullscreenElement === stage.current) void document.exitFullscreen().catch(() => {});
      setExpanded(false);
    } else {
      // Keep the viewport layout on mobile browsers without element fullscreen.
      setExpanded(true);
      void stage.current?.requestFullscreen?.().catch(() => {});
    }
  }

  function closePanel() {
    if (expanded) toggleSize();
    setRunning(false);
    setPanel(null);
  }

  useEffect(() => {
    function resize() {
      if (!document.fullscreenElement) setExpanded(false);
    }
    document.addEventListener("fullscreenchange", resize);
    return () => document.removeEventListener("fullscreenchange", resize);
  }, []);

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
    if (conflict) return toast.error("Load the latest draft before switching scripts.");
    if ((dirty || unsafe) && !window.confirm("Replace this draft? Save a copy in the library first to keep your edits.")) return;
    stop();
    edit(script);
    setDismissed(true);
    setSelection(null);
    setPanel(null);
  }

  function save(copy = false) {
    if (empty) return;
    const next = {
      id: copy || conflict ? crypto.randomUUID() : id,
      title: title.trim() || text.trim().split("\n")[0].slice(0, 56),
      text,
    };
    if (saveScripts([next, ...scripts.filter((script) => script.id !== next.id)])) {
      if (!conflict) edit(next);
      toast.success(conflict ? "Copy saved. Load the latest draft to resume editing." : "Script saved in this browser.");
    }
  }

  function remove(script: Script) {
    if (!window.confirm(`Delete “${script.title}” from the library? Open drafts and recordings will stay on this device.`)) return;
    saveScripts(scripts.filter((item) => item.id !== script.id));
  }

  function copyGuest(script: Script) {
    if (!window.confirm("Copy this browser’s guest script to your workspace library? The original stays in guest mode. Recordings stay separate.")) return;
    const copy = { ...script, title: script.title.trim() || "Guest script" };
    if (saveScripts([copy, ...scripts])) {
      if (!dirty && !unsafe) load(copy);
      toast.success("Guest script copied to your library.");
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
      closePanel();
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
    <div ref={stage} className={cn("@container space-y-5 text-foreground accent-primary", dark && "studio-dark",
      expanded && "fixed inset-0 z-50 h-dvh overflow-auto overscroll-contain bg-[#172d35] p-2")}>
      {!prompter && (
        <div className="mb-2 flex items-start justify-between gap-1">
          <StudioTour show={(target) => {
            setPanel(target === "recorder" ? null : target);
            requestAnimationFrame(() => {
              const selector = target === "library" ? '[aria-label="Start from a template"]'
                : target === "timing" ? 'input[type="number"]' : '[aria-label="Microphone input"]';
              const control = stage.current?.querySelector<HTMLElement>(selector);
              control?.focus({ preventScroll: true });
              control?.scrollIntoView({ block: "center" });
            });
          }} />
          <Button variant="ghost" size="sm" aria-pressed={dark} aria-label="Dark studio" title="Dark studio"
            className="shrink-0 max-sm:size-9" onClick={() => setTemporaryDark(setDark(!dark) ? undefined : !dark)}>
            {dark ? <Sun /> : <Moon />}<span className="hidden sm:inline">Dark studio</span>
          </Button>
        </div>
      )}
      {prompter ? (
        <Teleprompter text={text} seconds={stats.seconds} pace={stats.pace} exit={closePanel}
          running={running} setRunning={setRunning} session={session} expanded={expanded} toggleSize={toggleSize} />
      ) : (
        <section aria-label="Script editor" className="overflow-hidden rounded-2xl border border-[#cadad5] bg-white shadow-[0_5px_18px_#172d3508]">
          {unsafe && (
            <div role="alert" className="flex flex-wrap items-center gap-2 bg-[#ffe1ad] px-4 py-2 text-sm text-[#572d0e]">
              {conflict ? <>Another tab changed the draft. Save a copy before reloading.
                <Button size="sm" variant="outline" onClick={() => {
                  if (!window.confirm("Discard the draft in this tab and load the latest one?")) return;
                  stop();
                  setSelection(null);
                  reload();
                }}>Load latest</Button></> : "Draft unavailable on this device. Download a copy before leaving."}
            </div>
          )}
          {!dismissed && scope !== "guest" && initialText && text !== initialText && (
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2 text-sm">
              <p className="mr-auto">You have an open draft.</p>
              <Button size="sm" variant="outline" onClick={() => load({ id: crypto.randomUUID(), text: initialText, title: "" })}>Use practice script</Button>
              <Button size="sm" variant="ghost" onClick={() => setDismissed(true)}>Keep draft</Button>
            </div>
          )}
          <div className="flex items-center gap-1 border-b border-[#e1ebe7] px-2 py-3 @md:px-4">
            <Input value={title} maxLength={80} aria-label="Script title" placeholder="Untitled script"
              className="mr-auto h-9 truncate border-transparent px-2 font-semibold shadow-none placeholder:text-muted-foreground hover:border-[#cadad5] md:text-base"
              onChange={(event) => edit({ ...draft, title: event.target.value })} />
            <Button variant="ghost" size="sm" aria-label="Script library" title="Script library"
              aria-expanded={panel === "library"} className="aria-expanded:bg-[#def1ec]"
              onClick={() => setPanel(panel === "library" ? null : "library")}>
              <Library /><span className="hidden @md:inline">Library</span>
            </Button>
            <Button variant="outline" size="sm" disabled={empty} onClick={() => save()}
              title="Save script (Ctrl or ⌘ + S)" aria-keyshortcuts="Control+S Meta+S">
              <Save />{conflict ? "Save a copy" : "Save"}
            </Button>
            <Button size="icon-sm" variant="ghost" disabled={empty} onClick={download}
              title="Download .txt" aria-label="Download .txt"><Download /></Button>
          </div>

          {panel === "library" && (
            <section aria-label="Script library" className="space-y-2 border-b bg-[#f4f9f7] p-4 text-sm @md:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="mr-auto font-medium">Saved in this browser</h2>
                {!conflict && scripts.some((s) => s.id === id) && <Button variant="ghost" size="sm" disabled={empty} onClick={() => save(true)}>Save a copy</Button>}
                <Button variant="outline" size="sm" onClick={() => load({ id: crypto.randomUUID(), title: "", text: "" })}><FilePlus2 />New script</Button>
              </div>
              <ScriptSources load={load} save={(sections) => {
                if (!saveScripts([...sections, ...scripts])) return false;
                if (!dirty && !unsafe) load(sections[0]);
                toast.success(sections.length === 1 ? "Script added to your library." : `Added ${sections.length} sections to your library.`);
                return true;
              }} />
              {guest && <Button size="sm" variant="outline" onClick={() => copyGuest(guest)}>Copy guest draft to library</Button>}
              {scope === "guest" && <p className="text-xs text-muted-foreground">After signing in on this device, open Library to copy your guest draft.</p>}
              {scripts.length === 0 && <p className="text-muted-foreground">Save a script to open it here next time.</p>}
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
              <div className="flex flex-wrap items-center justify-between border-t pt-2 text-xs text-muted-foreground">
                <span>{(bytes / 1024).toFixed(1)} KB in drafts and scripts</span>
                <Button size="sm" variant="ghost" disabled={!bytes && !unsafe} onClick={() => {
                  if (clearScripts()) {
                    stop();
                    setSelection(null);
                    setDismissed(true);
                  }
                }}>Clear scripts</Button>
              </div>
            </section>
          )}

          <div className="pt-3">
            <Textarea aria-label="Text to read aloud" placeholder="Start writing or paste your script here…"
              className={cn(page, "field-sizing-fixed resize-y rounded-none border-0 shadow-none placeholder:text-muted-foreground focus-visible:ring-inset focus-visible:ring-ring/50 md:text-xl", cue && "hidden")}
              value={text} maxLength={TEXT_MAX_LENGTH} dir="auto"
              onChange={(event) => {
                edit({ ...draft, text: event.target.value });
                setDismissed(true);
                setSelection(null);
              }}
              onSelect={({ currentTarget: { selectionStart: start, selectionEnd: end } }) => {
                setSelection(text.slice(start, end).trim() ? { start, end } : null);
              }} />
            {cue && (
              <div className={page} dir="auto">
                {text.slice(0, cue.start)}
                <mark ref={current} className="rounded-sm bg-[#ffe1ad] text-[#382314]">{text.slice(cue.start, cue.end)}</mark>
                {text.slice(cue.end)}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-xs text-muted-foreground tabular-nums @md:px-6">
            <span>{stats.words} {stats.words === 1 ? "word" : "words"}</span>
            <span className="flex items-center gap-1"><Clock3 className="size-3.5" />{clock(stats.seconds)} est.{settings.pace && ` at ${settings.pace} wpm`}</span>
            {dirty && !unsafe && <span>Draft saved locally</span>}
            <span role="status" className="ml-auto">
              {cue ? `${cue.paused ? "Paused" : "Reading"} · ${cue.index + 1} of ${cue.count}` :
                `${text.length.toLocaleString("en")} / ${TEXT_MAX_LENGTH.toLocaleString("en")} characters`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 border-t border-[#d9e6e2] bg-[#f7faf9] p-3 @md:px-5 @md:py-4">
            <Button className="h-10 flex-1 @2xl:flex-none"
              onClick={toggle} disabled={empty || supported === false} data-feature="speech" title="Play or pause (Ctrl or ⌘ + Enter)" aria-keyshortcuts="Control+Enter Meta+Enter">
              {cue && !cue.paused ? <><Pause fill="currentColor" />Pause</> :
                <><Play fill="currentColor" />{cue ? "Resume" : selection ? "Play selection" : "Play in browser"}</>}
            </Button>
            {cue && <Button variant="outline" onClick={stop} title="Stop (Esc)"><Square fill="currentColor" />Stop</Button>}
            <Button variant="ghost" size="icon" disabled={empty || supported === false} onClick={replay} title="Replay" aria-label="Replay">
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
                setRunning(false);
                setPanel("prompter");
              }}>
                <TextQuote />Teleprompter
              </Button>
            </div>
          </div>
          {supported !== undefined && (!supported || !voices.length || (settings.voice && !voice)) && (
            <p role="status" className="border-t px-4 py-2 text-xs leading-relaxed text-muted-foreground @md:px-6">
              {!supported ? "This browser can’t read aloud. You can still use the teleprompter and record yourself."
                : !voices.length ? "No voices listed. Try browser playback or install a voice in your device’s speech settings."
                : "Your saved voice is unavailable. Playback uses the browser default until you choose another voice."}
            </p>
          )}
          {(panel === "voice" || panel === "timing") && (
            <div className="border-t border-[#d9e6e2] p-4 text-sm @md:px-6">
              {panel === "voice" ? <VoiceSettings voices={voices} settings={settings} update={update} /> :
                <Timing settings={settings} update={update} stats={stats} />}
            </div>
          )}
        </section>
      )}
      <RecordingDesk keepScript={keepScript} scope={scope} script={draft} target={settings.target}
        prompter={prompter} onScroll={syncScroll} onPace={(pace: number) => {
          persist({ pace });
          toast.success(`Timing and teleprompter now use ${pace} words per minute.`);
        }} />
    </div>
  );
}
