import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { clock, estimate } from "./script";
import { voiceKey, voiceLanguage } from "./use-speech";
import type { Preferences } from "./use-studio";

type SettingsProps = {
  settings: Preferences;
  update: (patch: Partial<Preferences>) => void;
};

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

function Speed({ settings, update }: SettingsProps) {
  return (
    <label>
      Speed <span className="float-right tabular-nums">{settings.rate}×</span>
      <input type="range" className="block h-9 w-full" min="0.5" max="2" step="0.05"
        value={settings.rate} onChange={(event) => update({ rate: event.target.valueAsNumber })} />
    </label>
  );
}

export function VoiceSettings({ voices, settings, update }: SettingsProps & { voices: SpeechSynthesisVoice[] }) {
  const { dictionary, language, voice, pitch } = settings;
  const languages = [...new Set(voices.map((item) => voiceLanguage(item.lang)).filter(Boolean))].sort();
  const available = voices.filter((item) => !language || voiceLanguage(item.lang) === language);

  return (
    <div className="space-y-3">
      <div className="grid gap-4 @md:grid-cols-2 @4xl:grid-cols-[1fr_1.4fr_1fr_1fr]">
        <label className="grid min-w-0 gap-1 [&>div]:w-full [&>div]:min-w-0">
          Language
          <NativeSelect value={language} onChange={(event) => update({ language: event.target.value, voice: "" })}>
            <option value="">All languages</option>
            {language && !languages.includes(language) && <option value={language}>{language} (unavailable)</option>}
            {languages.map((lang) => <option key={lang} value={lang}>{languageNames.of(lang)}</option>)}
          </NativeSelect>
        </label>
        <label className="grid min-w-0 gap-1 [&>div]:w-full [&>div]:min-w-0">
          Voice
          <NativeSelect value={voice} onChange={(event) => update({ voice: event.target.value })}>
            <option value="">Browser default</option>
            {voice && !available.some(item => voiceKey(item) === voice) &&
              <option value={voice} disabled>Saved voice unavailable</option>}
            {available.map((item) => (
              <option key={voiceKey(item)} value={voiceKey(item)}>{item.name} ({item.lang})</option>
            ))}
          </NativeSelect>
        </label>
        <Speed settings={settings} update={update} />
        <label>
          Pitch <span className="float-right tabular-nums">{pitch}×</span>
          <input type="range" className="block h-9 w-full" min="0.5" max="2" step="0.05"
            value={pitch} onChange={(event) => update({ pitch: event.target.valueAsNumber })} />
        </label>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Browser default lets your device choose a voice. Some voices use an online service.
        The sample library contains recordings and can’t read your script.
      </p>
      <details className="border-t border-[#d9e6e2] pt-3">
        <summary className="cursor-pointer font-medium text-primary">
          Pronunciation dictionary ({dictionary.length})
        </summary>
        <p className="my-2 text-xs text-muted-foreground">Match whole words and phrases, ignoring case. Only playback changes.</p>
        <form className="grid items-end gap-2 @md:grid-cols-[1fr_1fr_auto]" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          const spelling = String(data.get("spelling")).trim();
          const spoken = String(data.get("spoken")).trim();
          if (!spelling || !spoken) return;
          const rest = dictionary.filter((entry) => entry.spelling.toLowerCase() !== spelling.toLowerCase());
          update({ dictionary: [{ spelling, spoken }, ...rest] });
          form.reset();
        }}>
          <label>Written as<Input className="mt-1" name="spelling" required maxLength={60} placeholder="SQL" /></label>
          <label>Read as<Input className="mt-1" name="spoken" required maxLength={60} placeholder="sequel" /></label>
          <Button disabled={dictionary.length >= 50} variant="outline">
            {dictionary.length >= 50 ? "50 entries saved" : "Add pronunciation"}
          </Button>
        </form>
        <ul className="mt-2 max-h-48 divide-y overflow-y-auto">
          {dictionary.map((entry) => (
            <li key={entry.spelling} className="flex items-center justify-between gap-2">
              <span className="wrap-anywhere">{entry.spelling} → {entry.spoken}</span>
              <Button size="icon" variant="ghost" aria-label={`Remove ${entry.spelling}`}
                onClick={() => update({ dictionary: dictionary.filter((word) => word !== entry) })}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export function Timing({ settings, update, stats }: SettingsProps & { stats: ReturnType<typeof estimate> }) {
  const { budget, pace, cut, requiredPace } = stats;
  return (
    <div className="grid items-center gap-4 @md:grid-cols-2 @3xl:grid-cols-[1fr_1fr_1.5fr]">
      <label>
        Target in seconds
        <Input type="number" className="mt-1" min="1" max="3600" required defaultValue={settings.target}
          onChange={({ target }) => {
            if (target.validity.valid) update({ target: target.valueAsNumber });
          }}
          onBlur={({ target }) => { target.value = String(settings.target); }} />
      </label>
      {settings.pace ? (
        <div>
          <p>Personal pace · {pace} words/min</p>
          <button className="min-h-9 font-medium text-primary underline underline-offset-4"
            onClick={() => update({ pace: undefined })}>Use playback speed</button>
        </div>
      ) : <Speed settings={settings} update={update} />}
      <p className="text-sm leading-relaxed @md:col-span-2 @3xl:col-span-1">
        At {pace} words/min, {clock(settings.target)} fits about {budget} words.{" "}
        {cut > 0
          ? <strong className="text-[#974816]">Cut {cut} {cut === 1 ? "word" : "words"} or read at {requiredPace} words/min.</strong>
          : stats.words > 0 && <strong className="text-primary">Within target.</strong>}
      </p>
    </div>
  );
}
