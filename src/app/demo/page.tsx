import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { previewOnly } from "@/lib/preview";
import { TextInputPanel } from "@/features/dashboard/components/text-input-panel";

export const metadata = { title: "Rehearsal studio" };

const example = "At six in the morning, the harbour still belongs to the birds. Then a rope creaks. A gull calls. One by one, the boats edge into the light.\n\nListen closely. Can you hear the town waking up?";

export default function DemoPage() {
  if (!previewOnly) notFound();
  return (
    <main className="studio-page min-h-dvh bg-[#f2f6f4] text-foreground">
      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8">
        <header className="flex items-center justify-between gap-2 border-b border-[#cbdad6] py-5">
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Image src="/logo.svg" alt="" width={30} height={30} /> Resonance
          </Link>
          <nav className="flex items-center gap-2 text-sm font-medium sm:gap-4">
            <Link href="/samples" className="hover:underline">Samples</Link>
            <Link href="/guide" className="hidden hover:underline sm:block">Studio guide</Link>
            <Link href="/sign-in" className="rounded-lg border border-[#b7cbc5] bg-white px-4 py-2.5 hover:border-[#006e66]">Sign in</Link>
          </nav>
        </header>
        <div className="relative flex items-center justify-between gap-4 pt-7 pb-4 sm:pt-10 sm:pb-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Rehearsal studio</h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">Read the sample aloud or paste your own script. Try a new pace, then record a take.</p>
          </div>
          <svg aria-hidden="true" viewBox="0 0 324 88" className="hidden w-1/3 md:block">
            {Array.from({length: 81}, (_, i) => {
              const amp = 2 + (0.2 + 0.8 * Math.abs(Math.sin(i * 3.84))) * (29 + 10 * Math.cos(i * 0.36)) * Math.abs(Math.sin(i * 0.15));
              return <path key={i} d={`M${i*4+2} ${44-amp}v${2*amp}`} stroke={i < 48 ? "#00736a" : "#a9c5bf"} strokeWidth="2.4" strokeLinecap="round" />;
            })}
            <path d="M192 0v88" stroke="#c65736" strokeWidth="2"/>
          </svg>
        </div>
        <TextInputPanel guest initialText={example} />
        <footer className="flex flex-wrap items-start justify-between gap-3 py-6 text-sm leading-relaxed text-muted-foreground">
          <p className="max-w-xl">Drafts stay in this browser. Some voices use online services. Keep or download your takes before leaving.</p>
          <Link href="/guide" className="font-medium underline underline-offset-4">Guide and shortcuts</Link>
        </footer>
      </div>
    </main>
  );
}
