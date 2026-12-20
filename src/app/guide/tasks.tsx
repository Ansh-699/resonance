"use client";

import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { TEXT_MAX_LENGTH } from "@/features/text-to-speech/data/constants";

const rehearsalTasks = [
  [
    "Hear one sentence",
    "Open the studio. In the sample script, select “Can you hear the town waking up?” and choose Play selection.",
    "Follow the highlight as the browser reads. Choose Replay to listen again or clear the selection to hear the whole script.",
    "Open Voice to try a different language, voice, speed or pitch. Choices depend on your device and some voices use an online speech service.",
  ],
  [
    "Fix a pronunciation",
    "Open Voice, then Pronunciation dictionary. Enter SQL under Written as and sequel under Read as.",
    "Choose Add pronunciation, then play a sentence containing SQL. The dictionary changes playback and keeps the script intact.",
  ],
  [
    "Fit a script into 30 seconds",
    "Open Timing and set Target in seconds to 30. At 1× speed, that gives you about 75 words.",
    "Cut a few words or adjust Speed until you see Within target. Record a practice take to check the actual time, including pauses.",
  ],
  [
    "Read with the teleprompter",
    "Set your pace in Timing, then open Teleprompter. Choose Start scroll and follow the highlighted line.",
    "Touch the script or use the mouse wheel to pause. Choose Start scroll to continue or Exit to edit.",
  ],
  [
    "Record and compare takes",
    "Under Voice takes, choose Record a take. Allow microphone access in a supported browser over a secure connection.",
    "Wait for the recording timer, read aloud, then choose Stop recording. This captures your microphone. Browser speech stops during recording.",
    "Choose Record another take. Play each take in turn to compare them, then use Download WAV before leaving or reloading. Takes only last on this page.",
  ],
  [
    "Trim silence from a WAV",
    "Play the take and note the times of your first and last words. Choose Trim and enter the start and end in seconds.",
    "Choose Apply trim and listen again. Reopen Trim to Restore original or use Download WAV to keep this edit.",
  ],
  [
    "Save a script or make a copy",
    `Enter up to ${TEXT_MAX_LENGTH.toLocaleString("en")} characters, give the script a title and choose Save. Open Library to find it later or Save a copy to try another version.`,
    "Scripts and settings stay in this browser, separately for guests and each workspace. Use Download .txt to move your script to another device or keep a backup.",
  ],
  [
    "Compare two voice samples",
    "Open Voice samples. Search for a name or filter by language, region or category. Pin two recordings and play each one. Remove a pin to try a different recording.",
    "Use the recordings for reference. For your own script, choose a voice from your device in the studio.",
  ],
  [
    "Troubleshoot missing audio",
    "If speech playback fails, try Browser default in Voice, install a system voice or switch to a browser with speech support.",
    "If recording fails, check the microphone connection and site permissions, then try another take.",
  ],
];

const generationTasks = [
  [
    "Generate speech",
    "Sign in and select a workspace. Open Text to speech and paste a script.",
    "Choose a voice in Settings or tap the voice name on mobile. On desktop, check the estimated cost below the script. Choose Generate speech.",
  ],
  [
    "Compare voices",
    "Open Explore voices. Search for a name or filter by language, region or category.",
    "Pin two recordings and play each one. Remove a pin to try a different recording.",
  ],
  [
    "Find a previous recording",
    "Open History in Text to speech and select a recording.",
    "Play the recording or use the download control to save a copy.",
  ],
];

export function Tasks({ previewOnly }: { previewOnly: boolean }) {
  const tasks = previewOnly ? rehearsalTasks : generationTasks;
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const words = term.split(/\s+/);
  const matches = tasks.filter(task => {
    const text = task.join(" ").toLowerCase();
    return words.every(word => text.includes(word));
  });

  return (
    <section aria-label="Studio tasks" className="rounded-2xl border border-[#cadad5] bg-white px-4 sm:px-6">
      <div className="relative my-4">
        <Search size={18} aria-hidden className="absolute top-3 left-3 text-[#48645f]" />
        <Input type="search" aria-label="Search tasks" placeholder="Search studio tasks…" value={query}
          onChange={event => setQuery(event.target.value)}
          className="h-11 border-[#b7cbc5] pl-10 shadow-none" />
      </div>
      <p role="status" className={matches.length ? "sr-only" : "pb-4 text-[#48645f]"}>
        {matches.length ? `${matches.length} matching tasks` : "No matching tasks. Try “voice” or “recording”."}
      </p>
      <div className="divide-y divide-[#d9e6e2] border-t border-[#d9e6e2]">
        {tasks.map((task, index) => (
          <details key={task[0]} hidden={!matches.includes(task)} open={!!term || index === 0} className="group">
            <summary className="flex cursor-pointer items-center justify-between gap-3 py-4 font-medium hover:text-[#006e66] group-open:text-[#006e66]">
              {task[0]}<ChevronDown size={18} aria-hidden className="shrink-0 group-open:rotate-180" />
            </summary>
            <ol className="space-y-2 pb-5 text-sm leading-6 text-[#38544f]">
              {task.slice(1).map(step => (
                <li key={step}>
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" className="peer mt-1 size-4 shrink-0 accent-[#006e66]" />
                    <span className="peer-checked:line-through">{step}</span>
                  </label>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </div>
    </section>
  );
}
