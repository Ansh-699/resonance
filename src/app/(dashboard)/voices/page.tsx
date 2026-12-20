import type { Metadata } from "next";
import { previewOnly } from "@/lib/preview";
import { VoicesView } from "@/features/voices/views/voices-view";

export const metadata: Metadata = { title: "Voices" };

export default async function VoicesPage() {
  if (previewOnly) return <VoicesView />;

  const { trpc, HydrateClient, prefetch } = await import("@/trpc/server");
  prefetch(trpc.voices.getAll.queryOptions());

  return (
    <HydrateClient>
      <VoicesView />
    </HydrateClient>
  );
}
