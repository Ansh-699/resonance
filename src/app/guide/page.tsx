import { ContrastControl } from "@/components/contrast";
import Image from "next/image";
import Link from "next/link";
import { Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { previewOnly } from "@/lib/preview";
import { Tasks } from "./tasks";

export const metadata = {
  title: "Studio guide",
  description: previewOnly
    ? "Rehearse a script, compare takes and download your recording."
    : "Choose a voice, generate speech and revisit earlier recordings.",
};

const shortcuts = previewOnly ? [
  ["Play, pause or resume speech", "Ctrl + Enter"],
  ["Save this script", "Ctrl + S"],
  ["Toggle scroll with the script focused", "Space"],
  ["Stop speech and close the open panel", "Esc"],
] : [["Toggle the dashboard sidebar", "Ctrl + B"]];

export default function GuidePage() {
  return (
    <main className="min-h-dvh bg-[#f2f6f4] font-sans text-[#172d35]">
      <div className="mx-auto max-w-5xl px-4 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#cbdad6] py-5">
          <Link href="/" prefetch={false} className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Image src="/logo.svg" alt="" width={30} height={30} /> Resonance
          </Link>
          <nav aria-label="Guide" className="flex gap-4 text-sm font-medium text-[#006e66]">
            <a className="hover:underline" href="#shortcuts">Shortcuts</a>
            <a className="hover:underline" href="#changelog">Changelog</a>
          </nav>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-5 py-8 sm:py-10">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Studio guide</h1>
            <p className="mt-2 max-w-lg leading-relaxed text-[#48645f]">
              {previewOnly ? "Hear a line, find your pace and record a take you want to keep." :
                "Choose a voice, generate speech and revisit earlier recordings."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" asChild className="bg-[#006e66] text-white hover:bg-[#00534d]">
              <Link href={previewOnly ? "/demo" : "/text-to-speech"} prefetch={false}>
                {previewOnly ? "Open studio" : "Open text to speech"}
              </Link>
            </Button>
            {previewOnly && <Button size="lg" variant="outline" asChild><Link href="/samples">Voice samples</Link></Button>}
          </div>
        </div>

        <div className="grid items-start gap-8 pb-10 lg:grid-cols-[1fr_20rem] lg:gap-12">
          <Tasks previewOnly={previewOnly} />
          <aside className="space-y-8 text-sm leading-relaxed">
            <ContrastControl />
            <section id="shortcuts" tabIndex={-1} className="scroll-mt-5 rounded-2xl bg-[#172d35] p-4 text-white sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                <Keyboard aria-hidden size={20} /> Keyboard shortcuts
              </h2>
              <p className="mt-2 text-[#bee6dc]">On Mac, use ⌘ for Ctrl.</p>
              <dl className="mt-3 divide-y divide-white/15">
                {shortcuts.map(([action, keys]) => (
                  <div key={action} className="flex items-center justify-between gap-4 py-3">
                    <dt>{action}</dt>
                    <dd><Kbd className="h-6 bg-[#d8f5ef] px-2 font-mono whitespace-nowrap text-[#172d35]">{keys}</Kbd></dd>
                  </div>
                ))}
              </dl>
              {previewOnly && <p className="mt-2 text-[#bee6dc]">Exit the teleprompter to play speech. To finish a microphone take, use Stop recording.</p>}
            </section>
            <section id="changelog" tabIndex={-1} className="scroll-mt-5">
              <h2 className="text-lg font-semibold tracking-tight">Changelog</h2>
              <time dateTime="2026-12-20" className="mt-1 block text-[#006e66]">20 December 2026</time>
              <p className="mt-2 text-[#48645f]">
                {previewOnly
                  ? "Recover a draft, import subtitles and record with the teleprompter. Compare two takes, loop a waveform selection and keep the edit on this device."
                  : "Filter recordings by language, region or category and pin two to compare them."}
              </p>
            </section>
          </aside>
        </div>

        <footer className="flex flex-wrap justify-between gap-5 border-t border-[#cbdad6] py-6 text-sm leading-relaxed text-[#48645f]">
          <p className="max-w-2xl">
            Resonance counts the first click on selected features per page load. These counts exclude scripts and audio.
            Enable Do Not Track (DNT) or Global Privacy Control (GPC) to opt out.
          </p>
          <nav aria-label="GitHub" className="flex gap-5 font-medium text-[#006e66] underline underline-offset-4">
            <a href="https://github.com/Ansh-699/resonance#readme">Docs</a>
            <a href="https://github.com/Ansh-699/resonance/issues/new">Feedback</a>
          </nav>
        </footer>
      </div>
    </main>
  );
}
