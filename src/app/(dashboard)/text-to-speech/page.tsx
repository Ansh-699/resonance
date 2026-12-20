import { PageHeader } from "@/components/page-header";
import type { Metadata } from "next";
import { TextToSpeechView } from "@/features/text-to-speech/views/text-to-speech-view";
import { previewOnly } from "@/lib/preview";
import { TextInputPanel } from "@/features/dashboard/components/text-input-panel";

export const metadata: Metadata = { title: "Text to Speech" };

export default async function TextToSpeechPage({
  searchParams,
}: {
  searchParams: Promise<{ text?: string; voiceId?: string }>;
}) {
  const { text, voiceId } = await searchParams;

  if (previewOnly) {
    return (
      <div className="min-h-0 overflow-y-auto bg-[#f2f6f4]">
        <PageHeader title="Read aloud" />
        <div className="mx-auto max-w-5xl p-4 lg:p-10">
        <TextInputPanel initialText={typeof text === "string" ? text : ""} />
        </div>
      </div>
    );
  }

  const { trpc, HydrateClient, prefetch } = await import("@/trpc/server");
  prefetch(trpc.voices.getAll.queryOptions());
  prefetch(trpc.generations.getAll.queryOptions());

  return (
    <HydrateClient>
      <TextToSpeechView initialValues={{ text, voiceId }} />
    </HydrateClient>
  );
};

