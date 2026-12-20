"use client";

import { useAuth } from "@clerk/nextjs";
import { Coins } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScriptStudio } from "@/features/studio/script-studio";
import { COST_PER_UNIT, TEXT_MAX_LENGTH } from "@/features/text-to-speech/data/constants";
import { previewOnly } from "@/lib/preview";

export function TextInputPanel({ initialText = "", guest = false }: { initialText?: string; guest?: boolean }) {
  const text = initialText.slice(0, TEXT_MAX_LENGTH);
  if (!previewOnly) return <CloudPanel initialText={text} />;
  if (guest) return <ScriptStudio scope="guest" initialText={text} />;
  return <WorkspaceStudio initialText={text} />;
}

function WorkspaceStudio({ initialText }: { initialText: string }) {
  const { isLoaded, userId, orgId } = useAuth();
  if (!isLoaded || !userId || !orgId) return <p role="status">Opening studio…</p>;
  const scope = `${userId}:${orgId}`;
  return <ScriptStudio key={scope} scope={scope} initialText={initialText} />;
}

function CloudPanel({ initialText }: { initialText: string }) {
  const [text, setText] = useState(initialText);
  const router = useRouter();

  return (
    <div className="rounded-[22px] bg-linear-185 from-[#ff8ee3] from-15% via-[#57d7e0] via-39% to-[#dbf1f2] to-85% p-0.5 shadow-[0_0_0_4px_white]">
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
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="gap-1.5 border-dashed">
              <Coins className="size-3 text-chart-5" />
              <span className="text-xs tabular-nums">
                {text.length === 0 ? "Start typing to estimate" : `$${(text.length * COST_PER_UNIT).toFixed(4)} estimated`}
              </span>
            </Badge>
            <span className="text-xs text-muted-foreground">
              {text.length.toLocaleString()} / {TEXT_MAX_LENGTH.toLocaleString()} characters
            </span>
          </div>
        </div>
        <div className="flex items-center justify-end p-3">
          <Button size="sm" disabled={!text.trim()} className="w-full lg:w-auto"
            onClick={() => router.push(`/text-to-speech?text=${encodeURIComponent(text.trim())}`)}>
            Generate speech
          </Button>
        </div>
      </div>
    </div>
  );
}
