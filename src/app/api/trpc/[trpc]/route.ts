import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { previewOnly } from "@/lib/preview";
import { createTRPCContext } from "@/trpc/init";

async function handler(req: Request) {
  if (previewOnly) return new Response("Cloud services are disabled", { status: 503 });

  const { appRouter } = await import("@/trpc/routers/_app");
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: createTRPCContext,
  });
}

export { handler as GET, handler as POST };
