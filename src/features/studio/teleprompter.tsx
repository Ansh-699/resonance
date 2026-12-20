import { useEffect, useRef, useState } from "react";
import { Maximize, Minimize, Pause, Play, RotateCcw, Type, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clock } from "./script";

type Props = {
  text: string;
  seconds: number;
  pace: number;
  running: boolean;
  setRunning: (running: boolean) => void;
  session: number;
  expanded: boolean;
  toggleSize: () => void;
  exit: () => void;
};

export function Teleprompter({ text, seconds, pace, running, setRunning, session, expanded, toggleSize, exit }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    viewport.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const page = viewport.current;
    if (!running || !page || !seconds) return;
    const distance = () => Math.max(1, page.scrollHeight - page.clientHeight);
    const start = performance.now() - (page.scrollTop / distance()) * seconds * 1000;
    let frame: number;
    function scroll(now: number) {
      const progress = (now - start) / (seconds * 1000);
      page!.scrollTop = distance() * progress;
      if (progress >= 1) setRunning(false);
      else frame = requestAnimationFrame(scroll);
    }
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [running, seconds, session, setRunning]);

  function toggle() {
    const page = viewport.current!;
    if (page.scrollTop + page.clientHeight >= page.scrollHeight - 1) page.scrollTop = 0;
    setRunning(!running);
  }

  const height = expanded ? "max(35dvh, 100dvh - 16rem)" : "42svh";
  return (
    <section aria-label="Teleprompter" className="overflow-hidden rounded-2xl bg-[#172d35] text-white">
      <div className="relative leading-[1.6]" style={{ fontSize: `calc(clamp(1.5rem, 4vw, 2.5rem) * ${scale})` }}>
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[1.6em] -translate-y-1/2 border-y border-[#9ae2d9]/35 bg-[#9ae2d9]/10" />
        <div key={session} ref={viewport} tabIndex={0} aria-label="Script" role="region" dir="auto"
          className="overflow-auto overscroll-contain px-6 text-center font-medium wrap-anywhere whitespace-pre-wrap outline-offset-[-4px] focus-visible:outline-2 focus-visible:outline-[#9ae2d9]"
          style={{ height, paddingBlock: `calc((${height} - 1.6em) / 2)` }}
          onKeyDown={(event) => {
            if (event.key === " ") {
              event.preventDefault();
              toggle();
            } else if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) setRunning(false);
          }}
          onWheel={() => setRunning(false)} onTouchStart={() => setRunning(false)}>
          {text.trim()}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1 border-t border-white/20 p-3">
        <Button className="bg-[#a6ece0] text-[#172d35] hover:bg-[#d7fff5]" onClick={toggle}>
          {running ? <><Pause />Pause scroll</> : <><Play />Start scroll</>}
        </Button>
        <Button variant="ghost" size="icon" aria-label="Restart teleprompter" onClick={() => {
          setRunning(false);
          if (viewport.current) viewport.current.scrollTop = 0;
        }}><RotateCcw /></Button>
        <Button variant="ghost" size="icon" aria-label={expanded ? "Leave full screen" : "Full screen"} onClick={toggleSize}>
          {expanded ? <Minimize /> : <Maximize />}
        </Button>
        <Button className="ml-auto @lg:order-last" variant="ghost" onClick={exit}><X />Exit</Button>
        <label className="flex items-center gap-2 px-2">
          <Type className="size-4" />
          <input type="range" aria-label="Prompter text size" min="0.8" max="1.8" step="0.1" value={scale}
            aria-valuetext={`${Math.round(scale * 100)}%`} className="h-9 w-24 accent-[#a6ece0]"
            onChange={(event) => setScale(event.target.valueAsNumber)} />
        </label>
        <span className="ml-auto text-xs tabular-nums">{pace} words/min · {clock(seconds)}</span>
      </div>
    </section>
  );
}
