"use client";

import { getBundledVoices } from "../data/voice-scoping";
import { VoicesList } from "./voices-list";

const samples = getBundledVoices();

export function SampleLibrary() {
  return (
    <div className="space-y-6">
      <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
        Listen to original recordings. The studio reads your script using voices from your browser.
      </p>
      <VoicesList voices={samples} />
    </div>
  );
}
