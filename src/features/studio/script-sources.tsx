import { useRef, useState } from "react";
import { FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { importScript } from "./import-script";
import type { Script } from "./use-studio";

const templates = [
  {
    title: "Podcast",
    text: "Welcome to [show]. I’m [name].\n\nToday we’re asking one question. [Question]\n\nOur guest, [name], has spent [time] working on it. Let’s start with the moment that changed your mind.",
  },
  {
    title: "YouTube",
    text: "Here’s what [result] looks like. In the next [time], I’ll show you how I got there.\n\nFirst, [step]. Now watch what happens when [action].\n\nTry it yourself and let me know [question].",
  },
  {
    title: "Presentation",
    text: "Last week, [person] tried to [goal]. Here’s what got in the way.\n\n[Describe the problem.]\n\nWe tested [idea]. The result was [outcome].\n\nToday I’m asking for [decision].",
  },
  {
    title: "Interview",
    text: "I’m [name], and I work on [area].\n\nOne project I’m proud of is [project]. We needed to [goal], and my part was [role].\n\nI chose [action] because [reason]. It led to [result]. Here’s what I learned.",
  },
];

type Props = {
  load: (script: Script) => void;
  save: (scripts: Script[]) => boolean;
};

export function ScriptSources({ load, save }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Script[]>([]);
  const [busy, setBusy] = useState(false);

  async function read(source: File) {
    setError("");
    setPending([]);
    if (source.size > 512 * 1024) return setError("Choose a file up to 512 KB.");
    setBusy(true);
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await source.arrayBuffer());
      setPending(importScript(source.name, text).map((section) => ({ ...section, id: crypto.randomUUID() })));
    } catch (cause) {
      setError(cause instanceof Error && cause.constructor === Error ? cause.message : "Choose a UTF-8 text file and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect size="sm" aria-label="Start from a template" value="" onChange={(event) => {
          const item = templates.find(({ title }) => title === event.target.value);
          if (item) load({ ...item, id: crypto.randomUUID() });
        }}>
          <option disabled value="">Start from a template</option>
          {templates.map(({ title }) => <option key={title}>{title}</option>)}
        </NativeSelect>
        <input ref={file} type="file" hidden accept=".txt,.srt" onChange={({ currentTarget }) => {
          const source = currentTarget.files?.[0];
          currentTarget.value = "";
          if (source) void read(source);
        }} />
        <Button variant="outline" size="sm" disabled={busy} onClick={() => file.current?.click()}>
          <FileUp />{busy ? "Reading file…" : "Import TXT or SRT"}
        </Button>
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {pending.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-white p-3">
          <p className="mr-auto min-w-0 wrap-anywhere">{pending[0].title}</p>
          <Button size="sm" className="bg-[#006e66] text-white hover:bg-[#00534d]"
            onClick={() => { if (save(pending)) setPending([]); }}>
            {pending.length === 1 ? "Add to library" : `Add ${pending.length} sections`}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setPending([])}>Cancel</Button>
        </div>
      )}
    </>
  );
}
