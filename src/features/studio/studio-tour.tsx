import { useState } from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { useStored } from "./use-studio";

const tips = [
  { text: "Paste a script or find a template in your library.", action: "Show library", target: "library" },
  { text: "Set a time limit to see how many words will fit.", action: "Show timing", target: "timing" },
  { text: "Check your mic, then record. Choose Keep on device to save a take.", action: "Find mic", target: "recorder" },
] as const;
const flag = z.boolean();

export function StudioTour({ show }: { show: (target: typeof tips[number]["target"]) => void }) {
  const [hidden, hide] = useStored("resonance:tour", flag, false);
  const [temporary, setTemporary] = useState<boolean>();
  const [step, setStep] = useState(0);
  const tip = tips[step];

  function toggle(value: boolean) {
    setTemporary(hide(value) ? undefined : value);
    setStep(0);
  }

  if (temporary ?? hidden) {
    return <Button size="sm" variant="ghost" onClick={() => toggle(false)}><BookOpen />Studio tour</Button>;
  }

  return (
    <div role="group" aria-label="Studio tour" className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <p aria-live="polite" aria-atomic className="min-w-48 flex-1 leading-snug">
        <span className="mr-2 font-semibold text-primary tabular-nums">{step + 1} of {tips.length}</span>
        {tip.text}
      </p>
      <div className="flex items-center">
        <Button size="sm" variant="link" onClick={() => show(tip.target)}>{tip.action}</Button>
        <Button size="sm" variant="outline" onClick={() => step < tips.length - 1 ? setStep(step + 1) : toggle(true)}>
          {step < tips.length - 1 ? <>Next<ArrowRight /></> : "Finish"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => toggle(true)}>Skip tour</Button>
      </div>
    </div>
  );
}
