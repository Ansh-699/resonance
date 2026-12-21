import { useEffect, useRef, useState } from "react";
import { FlipHorizontal2, Maximize, Minimize, Pause, Play, RotateCcw, Type, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clock, type estimate } from "./script";

type Props = {
  text: string;
  stats: ReturnType<typeof estimate>;
  target: number;
  running: boolean;
  setRunning: (running: boolean) => void;
  session: number;
  expanded: boolean;
  toggleSize: () => void;
  exit: () => void;
};

export function Teleprompter({ text, stats, target, running, setRunning, session, expanded, toggleSize, exit }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [mirror, setMirror] = useState(false);
  const [fit, setFit] = useState(false);
  const [speed, setSpeed] = useState(1);
  const seconds = (fit ? target : stats.seconds) / speed;
  const pace = fit ? Math.ceil(stats.words * 60 / seconds) : Math.round(stats.pace * speed);

  useEffect(() => {
    viewport.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!running || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined;
    let active = true;
    async function keepAwake() {
      if (document.hidden || (lock && !lock.released)) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (active && !document.hidden && (!lock || lock.released)) lock = next;
        else await next.release();
      } catch {
        // Power-saving settings may prevent a lock. Scrolling still works.
      }
    }
    void keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", keepAwake);
      void lock?.release().catch(() => {});
    };
  }, [running]);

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

  const height = expanded ? "max(35dvh, 100dvh - var(--controls))" : "42svh";
  return (
    <section aria-label="Teleprompter" className="overflow-hidden rounded-2xl bg-[#172d35] text-white [--controls:22rem] @2xl:[--controls:16rem]">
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
          <div style={{ transform: mirror ? "scaleX(-1)" : undefined }}>{text.trim()}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1 border-t border-white/20 p-2 @md:px-3">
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
        <Button className="ml-auto @2xl:order-last" variant="ghost" onClick={exit}><X />Exit</Button>
        <Button variant="ghost" aria-label="Mirror script" aria-pressed={mirror} title="Mirror script for camera glass"
          className="aria-pressed:bg-[#a6ece0] aria-pressed:text-[#172d35]" onClick={() => setMirror(!mirror)}>
          <FlipHorizontal2 />Mirror script
        </Button>
        <label className="ml-auto flex items-center gap-2 px-2 @2xl:ml-0">
          <Type className="size-4" />
          <input type="range" aria-label="Prompter text size" min="0.8" max="1.8" step="0.1" value={scale}
            aria-valuetext={`${Math.round(scale * 100)}%`} className="h-9 w-24 accent-[#a6ece0]"
            onChange={(event) => setScale(event.target.valueAsNumber)} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-white/15 p-2 text-xs tabular-nums @md:px-3">
        <div role="group" aria-label="Scroll timing" className="flex w-full rounded-lg bg-black/20 p-0.5 @2xl:w-auto">
          {[false, true].map((useTarget) => {
            const label = useTarget ? "Fit target" : "Estimated pace";
            return (
              <Button key={label} variant="ghost" size="sm" aria-label={label} aria-pressed={fit === useTarget}
                className="flex-1 gap-1.5 px-2 text-xs aria-pressed:bg-[#a6ece0] aria-pressed:text-[#172d35]"
                onClick={() => { setFit(useTarget); setSpeed(1); }}>
                {label} <span>{clock(useTarget ? target : stats.seconds)}</span>
              </Button>
            );
          })}
        </div>
        <label className="flex flex-1 items-center gap-2 px-1 @2xl:max-w-80">
          Speed
          <input type="range" aria-label="Scroll speed" min="0.5" max="2" step="0.1" value={speed}
            aria-valuetext={`${speed}×`} className="h-9 w-16 flex-1 accent-[#a6ece0]"
            onChange={(event) => setSpeed(event.target.valueAsNumber)} />
          <span className="w-7">{speed.toFixed(1)}×</span>
        </label>
        <output className="ml-auto px-1">{pace} wpm · {clock(Math.round(seconds))}</output>
      </div>
    </section>
  );
}
