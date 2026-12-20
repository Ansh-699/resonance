"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { previewOnly } from "@/lib/preview";
import { useTRPC } from "@/trpc/client";
import { describeVoice } from "../data/voice-scoping";
import { SampleLibrary } from "../components/sample-library";
import { VoiceActions } from "../components/voice-card";
import { VoiceCreateDialog } from "../components/voice-create-dialog";
import { VoicesList } from "../components/voices-list";

function CloudVoices() {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(trpc.voices.getAll.queryOptions());
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">Browse team voices and built-in recordings.</p>
        <VoiceCreateDialog>
          <Button><Plus />Custom voice</Button>
        </VoiceCreateDialog>
      </div>
      <VoicesList voices={[...data.custom, ...data.system].map((voice) => describeVoice(voice))}
        actions={(voice) => <VoiceActions voice={voice} />} />
    </div>
  );
}

export function VoicesView() {
  return (
    <div className="flex-1 overflow-y-auto bg-[#f2f6f4] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-6xl">
        {previewOnly ? <SampleLibrary /> : <CloudVoices />}
      </div>
    </div>
  );
}
