import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clock } from "./script";

type Props = {
  text: string;
  seconds: number;
  pace: number;
  exit: () => void;
};

export function Teleprompter({ text, seconds, pace, exit }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const page = viewport.current;
    if (!running || !page) return;
    const distance = page.scrollHeight - page.clientHeight;
    const start = performance.now() - (page.scrollTop / distance) * seconds * 1000;
    let frame: number;
    function scroll(now: number) {
      const progress = (now - start) / (seconds * 1000);
      page!.scrollTop = distance * progress;
      if (progress >= 1) setRunning(false);
      else frame = requestAnimationFrame(scroll);
    }
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [running, seconds]);

  function reset() {
    setRunning(false);
    if (viewport.current) viewport.current.scrollTop = 0;
  }

  return (
    <section aria-label="Teleprompter" className="overflow-hidden rounded-2xl bg-[#172d35] text-white">
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-14 -translate-y-1/2 border-y border-[#9ae2d9]/35 bg-[#9ae2d9]/10" />
        <div ref={viewport} tabIndex={0} aria-label="Script" role="region"
          className="h-[42svh] overflow-auto overscroll-contain px-6 py-[21svh] text-center text-2xl leading-14 font-medium wrap-anywhere whitespace-pre-wrap @md:text-4xl @md:leading-14"
          onWheel={() => setRunning(false)} onTouchStart={() => setRunning(false)}>
          {text.trim()}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1 border-t border-white/20 p-3">
        <Button className="bg-[#a6ece0] text-[#172d35] hover:bg-[#d7fff5]" onClick={() => {
          const page = viewport.current!;
          if (page.scrollTop + page.clientHeight >= page.scrollHeight - 1) reset();
          setRunning(!running);
        }}>
          {running ? <><Pause />Pause scroll</> : <><Play />Start scroll</>}
        </Button>
        <Button variant="ghost" size="icon" aria-label="Restart teleprompter" onClick={reset}><RotateCcw /></Button>
        <span className="ml-1 text-xs tabular-nums">{pace} words/min · {clock(seconds)}</span>
        <Button className="ml-auto" variant="ghost" onClick={exit}><X />Exit</Button>
      </div>
    </section>
  );
}
