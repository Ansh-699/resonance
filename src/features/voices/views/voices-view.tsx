"use client";

import { previewOnly } from "@/lib/preview";
import { useTRPC } from "@/trpc/client";
import { useQueryState } from "nuqs";
import { useSuspenseQuery } from "@tanstack/react-query";

import { getBundledVoices } from "../data/voice-scoping";
import { VoicesList } from "../components/voices-list";
import { voicesSearchParams } from "../lib/params";
import { VoicesToolbar } from "../components/voices-toolbar";

function VoicesContent() {
  const [query] = useQueryState(
    "query",
    voicesSearchParams.query
  );
  if (previewOnly) {
    return <VoicesList title="Built-in Voices" voices={getBundledVoices(query)} />;
  }

  return <CloudVoices query={query} />;
}

function CloudVoices({ query }: { query: string }) {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(
    trpc.voices.getAll.queryOptions({ query })
  );

  return (
    <>
      <VoicesList title="Team Voices" voices={data.custom} />
      <VoicesList title="Built-in Voices" voices={data.system} />
    </>
  );
};

export function VoicesView() {
  return (
    <div className="flex-1 space-y-10 overflow-y-auto p-3 lg:p-6">
      <VoicesToolbar />
      <VoicesContent />
    </div>
  );
};