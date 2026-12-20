import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { previewOnly } from "@/lib/preview";
import { SampleLibrary } from "@/features/voices/components/sample-library";

export const metadata = { title: "Voice samples" };

export default function Samples() {
  if (!previewOnly) notFound();
  return (
    <main className="min-h-dvh bg-[#f2f6f4] text-[#172d35]">
      <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-8">
        <header className="mb-6 flex items-center justify-between border-b py-5">
          <Link href="/demo" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Image src="/logo.svg" alt="" width={30} height={30} /> Resonance
          </Link>
          <Link href="/demo" className="rounded-lg border border-[#b7cbc5] bg-white px-4 py-2.5 text-sm font-medium hover:border-primary">Open studio</Link>
        </header>
        <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">Voice samples</h1>
        <Suspense fallback={<p role="status">Loading the sample library…</p>}>
          <SampleLibrary />
        </Suspense>
      </div>
    </main>
  );
}
