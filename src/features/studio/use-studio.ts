import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { TEXT_MAX_LENGTH } from "@/features/text-to-speech/data/constants";

const preferences = z.object({
  language: z.string(),
  voice: z.string(),
  rate: z.number().min(0.5).max(2),
  pitch: z.number().min(0.5).max(2),
  target: z.int().min(1).max(3600),
  pace: z.int().min(40).max(400).optional(),
  dictionary: z.array(z.object({
    spelling: z.string().trim().min(1).max(60),
    spoken: z.string().trim().min(1).max(60),
  })).max(50),
});
const script = z.object({
  id: z.string().min(1),
  title: z.string().max(80),
  text: z.string().max(TEXT_MAX_LENGTH),
});
const library = z.array(script);

export type Preferences = z.infer<typeof preferences>;
export type Script = z.infer<typeof library>[number];
const emptyLibrary: Script[] = [];
const defaults: Preferences = {
  language: "", voice: "", rate: 1, pitch: 1, target: 60, dictionary: [],
};

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  return () => window.removeEventListener("storage", refresh);
}

export function useStored<T>(key: string, schema: z.ZodType<T>, fallback: T) {
  const raw = useSyncExternalStore(subscribe, () => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }, () => null);
  const saved = useMemo(() => {
    if (raw === null) return fallback;
    try {
      return schema.parse(JSON.parse(raw));
    } catch {
      return null;
    }
  }, [raw, schema, fallback]);

  function save(next: T, reset = false) {
    try {
      if (saved === null && raw !== null && !reset) {
        toast.error("Couldn’t read your saved data. Download your script before leaving.");
        return false;
      }
      if (localStorage.getItem(key) !== raw) {
        toast.error("Another tab changed your data. Review it and try again.");
        return false;
      }
      if (reset) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new StorageEvent("storage", { key }));
      return true;
    } catch {
      toast.error("Couldn’t save on this device. Check browser storage or download your script.", { id: key });
      return false;
    }
  }
  return [saved ?? fallback, save, raw] as const;
}

export function useStudio(scope: string, initialText: string) {
  const [scripts, saveScripts, libraryRaw] = useStored(`resonance:${scope}:scripts`, library, emptyLibrary);
  const [stored, write, raw] = useStored<Script | null>(`resonance:${scope}:draft`, script, null);
  const [guest] = useStored<Script | null>("resonance:guest:draft", script, null);
  const [initial] = useState(() => ({ id: crypto.randomUUID(), title: "", text: initialText }));
  // Keep this tab's latest input even if another tab writes or storage fills up.
  const [local, setLocal] = useState<{ value: Script; base: string | null; failed: boolean }>();
  const draft = local?.value ?? stored ?? initial;
  const conflict = !!local && local.base !== raw;
  const unsafe = conflict || local?.failed;
  const original = scripts.find((item) => item.id === draft.id);
  const dirty = draft !== initial && (original ? original.text !== draft.text || original.title !== draft.title : !!(draft.title || (draft.text && draft.text !== initialText)));
  const libraryBytes = useMemo(() => new Blob([libraryRaw ?? ""]).size, [libraryRaw]);
  const bytes = libraryBytes + new Blob([raw ?? ""]).size;

  function edit(value: Script) {
    const ok = !conflict && write(value);
    setLocal({ value, base: ok ? JSON.stringify(value) : local ? local.base : raw, failed: !ok });
  }

  function clearScripts() {
    if (!window.confirm("Remove all saved scripts and the current draft from this browser for this workspace? Recordings stay on this device.")) return;
    if (!saveScripts([], true) || !write(null, true)) return;
    setLocal({ value: { id: crypto.randomUUID(), text: "", title: "" }, base: null, failed: false });
    return true;
  }

  useEffect(() => {
    if (!unsafe) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsafe]);
  const [saved, save] = useStored(`resonance:${scope}:voice`, preferences, defaults);
  const [temporary, setTemporary] = useState<Preferences>();
  const settings = temporary ?? saved;

  function update(patch: Partial<Preferences>) {
    const next = { ...settings, ...patch };
    setTemporary(save(next) ? undefined : next);
  }

  return {
    scripts, saveScripts, settings, update, draft, edit, dirty, conflict, unsafe, bytes,
    guest: scope !== "guest" && guest?.text.trim() && !scripts.some((s) => s.id === guest.id) ? guest : null,
    keepScript: (id: string) => {
      // Untouched practice scripts also need a stable project when their first take is kept.
      if (!local && raw === null && id === initial.id) write(initial);
    },
    clearScripts, reload: () => setLocal(undefined),
  };
}
