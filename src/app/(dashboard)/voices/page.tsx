import type { Metadata } from "next";
import type { SearchParams } from "nuqs/server";

import { previewOnly } from "@/lib/preview";

import { VoicesView } from "@/features/voices/views/voices-view";
import { voicesSearchParamsCache } from "@/features/voices/lib/params";

export const metadata: Metadata = { title: "Voices" };

export default async function VoicesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { query } = await voicesSearchParamsCache.parse(searchParams);

  if (previewOnly) return <VoicesView />;

  const { trpc, HydrateClient, prefetch } = await import("@/trpc/server");
  prefetch(trpc.voices.getAll.queryOptions({ query }));

  return (
    <HydrateClient>
      <VoicesView />
    </HydrateClient>
  );
};
