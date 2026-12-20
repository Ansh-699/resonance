import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import { z } from "zod";
import { useStored } from "@/features/studio/use-studio";
import { Pause, Pin, Play, X } from "lucide-react";
import { useQueryStates } from "nuqs";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { clock } from "@/features/studio/script";
import { useAudioPlayback } from "@/hooks/use-audio-playback";
import { cn } from "@/lib/utils";
import { filterVoices, type Recording } from "../data/voice-scoping";
import { voicesSearchParams } from "../lib/params";
import { VoicesToolbar } from "./voices-toolbar";

function Waveform({ seconds, bars }: NonNullable<Recording["waveform"]>) {
  return (
    <div className="flex items-center gap-3 text-xs tabular-nums text-muted-foreground">
      <svg viewBox="0 0 128 34" aria-hidden="true" className="hidden w-32 stroke-[#75a79e] @3xl:block">
        <path strokeWidth="2.5" strokeLinecap="round"
          d={bars.map((h, i) => `M${i * 4 + 2} ${17 - h}v${2 * h}`).join("")} />
      </svg>
      <span>{clock(seconds)}</span>
    </div>
  );
}

const selection = z.array(z.string()).max(2);
const noPins: string[] = [];

interface VoicesListProps {
  voices: Recording[];
  actions?: (voice: Recording) => ReactNode;
}

export function VoicesList({ voices, actions }: VoicesListProps) {
  const [filters, setFilters] = useQueryStates(voicesSearchParams);
  const { userId, orgId } = useAuth();
  const guest = usePathname() === "/samples";
  const scope = guest ? "guest" : userId && orgId ? userId + ":" + orgId : null;
  const [saved, write] = useStored("resonance:" + scope + ":pins", selection, noPins);
  const [temporary, setTemporary] = useState<{ scope: string | null; ids: string[] }>();
  const pins = temporary?.scope === scope ? temporary.ids : saved;
  function setPins(ids: string[]) {
    setTemporary(scope && write(ids, !ids.length) ? undefined : { scope, ids });
  }
  const { source, isLoading, isPlaying, toggleSource, pause } = useAudioPlayback();
  const results = filterVoices(voices, filters);
  const pinned = pins.flatMap((id) => voices.filter((voice) => voice.id === id));
  const visible = [...results, ...pinned].some((voice) => voice.src === source);

  useEffect(() => {
    if (!visible) pause();
  }, [visible, pause]);

  function togglePin(id: string) {
    const ids = pinned.map((voice) => voice.id);
    if (ids.includes(id)) setPins(ids.filter((item) => item !== id));
    else if (ids.length < 2) setPins([...ids, id]);
  }

  function playButton(voice: Recording, comparing = false) {
    const playing = source === voice.src && isPlaying;
    const loading = source === voice.src && isLoading;
    return (
      <Button size="icon-lg" className={cn("rounded-full", comparing && "bg-white text-primary hover:bg-[#def1ec]")}
        aria-label={`${playing || loading ? "Pause" : "Play"} ${comparing ? "pinned " : ""}${voice.name}`}
        onClick={() => toggleSource(voice.src)} aria-busy={loading}>
        {loading ? <Spinner /> : playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
      </Button>
    );
  }

  return (
    <div className="@container space-y-4">
      <VoicesToolbar voices={voices} />
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <p role="status" className="font-medium">
          {results.length} {results.length === 1 ? "recording" : "recordings"}
        </p>
        {Object.values(filters).some(Boolean) && (
          <Button variant="link" size="sm" onClick={() => setFilters(null)}>Clear filters</Button>
        )}
        {!pinned.length && <p className="text-muted-foreground">Pin two recordings to compare.</p>}
        {pinned.length === 2 && <p className="text-muted-foreground">Unpin a recording to compare another.</p>}
      </div>
      {pinned.length > 0 && (
        <section aria-label="Compare recordings"
          className="sticky top-0 z-10 grid grid-cols-2 divide-x divide-white/20 rounded-2xl bg-[#172d35] py-3 text-sm text-white">
          {pinned.map((voice) => (
            <div key={voice.id} className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-1 px-2 @xl:grid-cols-[auto_1fr_auto] @xl:gap-x-4 @xl:px-5">
              {playButton(voice, true)}
              <div className="col-span-2 row-start-2 min-w-0 @xl:col-span-1 @xl:row-start-auto">
                <p className="truncate font-semibold">{voice.name}</p>
                <p className="text-xs text-[#bee6dc] wrap-anywhere">{voice.labels.category}</p>
                <p className="text-xs text-[#bee6dc] wrap-anywhere">{voice.locale}</p>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Remove ${voice.name} from comparison`}
                onClick={() => togglePin(voice.id)}><X /></Button>
            </div>
          ))}
          {pinned.length === 1 && <p className="self-center px-4 text-[#bee6dc]">Pin another recording to compare.</p>}
        </section>
      )}
      {results.length === 0 ? (
        <p className="rounded-2xl border bg-white p-8 text-center text-sm text-muted-foreground">
          No recordings match. Try another name or clear the filters.
        </p>
      ) : (
        <ul className="divide-y rounded-2xl border bg-white [&_button]:scroll-mt-44">
          {results.map((voice) => {
            const selected = pins.includes(voice.id);
            const active = source === voice.src && (isPlaying || isLoading);
            return (
              <li key={voice.id} className={cn(
                "grid items-center gap-x-3 gap-y-2 px-3 py-4 first:rounded-t-2xl last:rounded-b-2xl @3xl:gap-6 @3xl:px-6 @3xl:py-5",
                voice.waveform
                  ? "grid-cols-[auto_1fr_auto_auto] @3xl:grid-cols-[auto_1fr_auto_1.6fr_auto]"
                  : "grid-cols-[auto_1fr_auto] @3xl:grid-cols-[auto_1fr_1.6fr_auto]",
                active && "bg-[#def1ec]",
              )}>
                {playButton(voice)}
                <div className="min-w-0">
                  <h2 className="font-semibold tracking-tight wrap-anywhere">{voice.name}</h2>
                  <p className="mt-1 text-xs text-muted-foreground wrap-anywhere">
                    {voice.locale}
                  </p>
                </div>
                {voice.waveform && <Waveform {...voice.waveform} />}
                <div className="col-span-full row-start-2 text-sm @3xl:col-span-1 @3xl:row-start-auto">
                  <p className="font-medium text-primary">
                    {voice.variant === "CUSTOM" && "Team / "}{voice.labels.category}
                  </p>
                  <p className="mt-0.5 text-muted-foreground wrap-anywhere">{voice.description}</p>
                </div>
                <div className="flex items-center justify-end gap-1">
                  <Button variant="outline" className="h-10 rounded-full shadow-none aria-pressed:border-primary aria-pressed:bg-[#def1ec] aria-pressed:text-primary"
                    aria-label={`${selected ? "Unpin" : "Pin"} ${voice.name}`} aria-pressed={selected}
                    onClick={() => togglePin(voice.id)} disabled={!selected && pinned.length === 2}>
                    <Pin fill={selected ? "currentColor" : "none"} />
                    <span className="hidden @xl:inline">{selected ? "Pinned" : "Pin"}</span>
                  </Button>
                  {actions?.(voice)}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
