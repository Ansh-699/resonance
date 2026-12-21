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
    "Take the tour or switch to dark mode",
    "In Studio tour, use Show library, Show timing or Find mic to jump to a control. Choose Next to move on or Skip tour to close it. Reopen it with Studio tour.",
    "Choose Dark studio for a dimmer workspace. Use the high contrast setting on this guide for stronger outlines.",
  ],
  [
    "Import TXT or SRT, or start with a template",
    "Open Library and choose Start from a template for a podcast, YouTube video, presentation or interview.",
    "For your own file, choose Import TXT or SRT. Use UTF-8 text up to 512 KB. Subtitle imports keep the text and remove timestamps.",
    "Check the title and choose Add to library. For long scripts, confirm the number of sections, then open each in order.",
  ],
  [
    "Fix a pronunciation",
    "Open Voice, then Pronunciation dictionary. Enter SQL under Written as and sequel under Read as.",
    "Choose Add pronunciation, then play a sentence containing SQL. The dictionary changes playback and keeps the script intact.",
  ],
  [
    "Fit a script into 30 seconds",
    "Open Timing and set Target in seconds to 30. At the default pace of 150 words per minute, that gives you about 75 words.",
    "Record a practice take and check how far over or under the target you finished. For a complete read, choose Use my pace when available. This estimates your pace from the number of words and the clip duration.",
    "Timing and scrolling now follow your pace. To reset, open Timing and choose Use playback speed.",
  ],
  [
    "Check microphone levels",
    "Under Voice takes, choose an input and select Check mic. Allow microphone access and speak at a comfortable volume.",
    "Watch the meter. Move closer if the signal is too quiet, or farther away if it clips. Choose End check before recording.",
  ],
  [
    "Read with the teleprompter",
    "Open Teleprompter. Choose Estimated pace for your usual reading time or Fit target to match the duration you set in Timing.",
    "Adjust the text size or choose Full screen. For camera glass, turn on Mirror script. Only the words flip.",
    "Choose Start scroll to rehearse. Adjust Speed from 0.5× to 2× without losing your place. Choosing either timing option resets speed to 1×.",
    "Choose Record a take to start recording and scrolling together after a three-second countdown.",
    "Touch the script or use the mouse wheel to pause scrolling. The microphone stays on. Choose Stop recording, then Exit to edit your take.",
  ],
  [
    "Mark a moment and add notes to a take",
    "Tap Mark while recording to flag a line. After stopping, exit the teleprompter if it’s open and choose Notes on the take.",
    "Choose a timestamp to jump back. Use the pencil to rename a mark, then choose Save note. To add a new note, pause at a line, type a reminder and choose Add note.",
    "If a note says Outside trim, choose Trim, then Restore original to reach that moment again.",
    "Choose Keep on device to save your notes with the take in this browser. WAV downloads contain audio only.",
    "Choose Download labels to export notes inside this clip. In Audacity, open the matching WAV and choose File → Import → Labels.",
  ],
  [
    "Record and compare takes",
    "Under Voice takes, choose Record a take. Allow microphone access in a supported browser over a secure connection.",
    "Wait for the recording timer, read aloud, then choose Stop recording. This captures your microphone. Browser speech stops during recording.",
    "Choose Record another take. Select Compare on two takes and play them in turn. Star a take to find it under Favorites in Filter takes.",
    "Choose Keep on device to reopen a take after leaving. Download WAV makes a separate copy of the current edit.",
  ],
  [
    "Trim silence from a WAV",
    "Choose Trim. Drag the waveform handles, enter start and end times or use Trim silence to remove quiet edges.",
    "Try Normalize, Fade in or Fade out. Choose Loop selection to hear your changes, then Apply trim.",
    "To undo the edit, reopen Trim and choose Restore original. Changes to kept recordings save automatically.",
  ],
  [
    "Save a script or make a copy",
    `Enter up to ${TEXT_MAX_LENGTH.toLocaleString("en")} characters, give the script a title and choose Save. Open Library to find it later or Save a copy to try another version.`,
    "The latest draft recovers on reload. Choose Download .txt for a backup. To bring a guest draft into a signed-in workspace on this browser, open Library and choose Copy guest draft to library. Recordings stay separate.",
  ],
  [
    "Manage storage and remove recordings",
    "Anyone using this browser profile can open guest scripts, kept guest recordings and their notes. Download backups and copy notes before clearing site data.",
    "Open Library to see script storage. Clear scripts removes the current draft and saved scripts from this workspace.",
    "Under Voice takes, delete a single take or choose Clear kept takes to remove all saved recordings for this workspace, including originals.",
  ],
  [
    "Compare two voice samples",
    "Open Voice samples. Search for a name or filter by language, region or category. Pin two recordings and play each one. Remove a pin to try a different recording.",
    "Your pins return on reload. Use these recordings for reference. For your own script, choose a voice from your device in the studio.",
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
