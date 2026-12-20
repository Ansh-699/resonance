"use client";

import { previewOnly } from "@/lib/preview";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Coins } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { 
  COST_PER_UNIT, 
  TEXT_MAX_LENGTH
} from "@/features/text-to-speech/data/constants";

export function TextInputPanel({ initialText = "" }: { initialText?: string }) {
  const [text, setText] = useState(() => initialText.slice(0, TEXT_MAX_LENGTH));
  const [speaking, setSpeaking] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (previewOnly) return () => window.speechSynthesis?.cancel();
  }, []);

  const handleGenerate = () => {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const trimmed = text.trim();
    if (!trimmed) return;

    if (previewOnly) {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
        toast.error("This browser doesn’t support speech playback.");
        return;
      }
      const speech = new SpeechSynthesisUtterance(trimmed);
      speech.onend = () => setSpeaking(false);
      speech.onerror = ({ error }) => {
        setSpeaking(false);
        if (error !== "canceled" && error !== "interrupted") {
          toast.error("Couldn’t play speech. Check that a system voice is installed.");
        }
      };
      setSpeaking(true);
      window.speechSynthesis.speak(speech);
      return;
    }

    router.push(`/text-to-speech?text=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="
      rounded-[22px] bg-linear-185 from-[#ff8ee3] from-15% via-[#57d7e0] via-39% to-[#dbf1f2] to-85% p-0.5 shadow-[0_0_0_4px_white]
    ">
      {/* Using px values for border-radius to ensure proper gradient border math (outer - padding = inner). */}
      {/* Standard classes like rounded-4xl use CSS calc() which doesn't align cleanly at corners. */}
      <div className="rounded-[20px] bg-[#F9F9F9] p-1">
        <div className="space-y-4 rounded-2xl bg-white p-4 drop-shadow-xs">
          <Textarea
            aria-label="Text to read aloud"
            placeholder="Start typing or paste your text here..."
            className="min-h-35 resize-none border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={TEXT_MAX_LENGTH}
          />

          {/* Bottom info */}

          <div className="flex items-center justify-between">
            {previewOnly ? (
              <span className="text-xs text-muted-foreground">
                Uses your browser’s default voice. No audio file is saved.
              </span>
            ) : (
              <Badge variant="outline" className="gap-1.5 border-dashed">
                <Coins className="size-3 text-chart-5" />
                <span className="text-xs">
                  {text.length === 0 ? (
                    "Start typing to estimate"
                  ) : (
                    <>
                      <span className="tabular-nums">
                        ${(text.length * COST_PER_UNIT).toFixed(4)}
                      </span>{" "}
                      estimated
                    </>
                  )}
                </span>
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">
              {text.length.toLocaleString()} / {TEXT_MAX_LENGTH.toLocaleString()} characters
            </span>
          </div>
        </div>

        {/* Action bar */}

        <div className="flex items-center justify-end p-3">
          <Button
            size="sm"
            disabled={!speaking && !text.trim()}
            onClick={handleGenerate}
            className="w-full lg:w-auto"
          >
            {speaking ? "Stop" : previewOnly ? "Play in browser" : "Generate speech"}
          </Button>
        </div>
      </div>
    </div>
  )
}