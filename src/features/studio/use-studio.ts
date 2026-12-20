import { useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { TEXT_MAX_LENGTH } from "@/features/text-to-speech/data/constants";

const preferences = z.object({
  language: z.string(),
  voice: z.string(),
  rate: z.number().min(0.5).max(2),
  pitch: z.number().min(0.5).max(2),
  target: z.int().min(1).max(3600),
  dictionary: z.array(z.object({
    spelling: z.string().trim().min(1).max(60),
    spoken: z.string().trim().min(1).max(60),
  })).max(50),
});
const library = z.array(z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(80),
  text: z.string().max(TEXT_MAX_LENGTH),
}));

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

function useStored<T>(key: string, schema: z.ZodType<T>, fallback: T) {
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

  function save(next: T) {
    try {
      if (saved === null) {
        toast.error("Couldn’t read your saved data. Download your script before leaving.");
        return false;
      }
      if (localStorage.getItem(key) !== raw) {
        toast.error("Another tab changed your data. Review it and try again.");
        return false;
      }
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new StorageEvent("storage", { key }));
      return true;
    } catch {
      toast.error("Couldn’t save on this device. Check browser storage or download your script.", { id: key });
      return false;
    }
  }
  return [saved ?? fallback, save] as const;
}

export function useStudio(scope: string) {
  const [scripts, saveScripts] = useStored(`resonance:${scope}:scripts`, library, emptyLibrary);
  const [saved, save] = useStored(`resonance:${scope}:voice`, preferences, defaults);
  const [temporary, setTemporary] = useState<Preferences>();
  const settings = temporary ?? saved;

  function update(patch: Partial<Preferences>) {
    const next = { ...settings, ...patch };
    setTemporary(save(next) ? undefined : next);
  }

  return { scripts, saveScripts, settings, update };
}
