import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { QuickAction } from "@/features/dashboard/data/quick-actions";

export function QuickActionCard({ title, description, href }: QuickAction) {
  const sample = new URLSearchParams(href.split("?")[1]).get("text") ?? "";
  return (
    <Link href={href} className="group flex items-center justify-between gap-3 rounded-lg px-3 py-4 hover:bg-white focus-visible:bg-white">
      <div className="min-w-0 space-y-1">
        <h3 className="font-medium text-foreground group-hover:text-primary">{title}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{sample.trim().split(/\s+/).length} words</span>
      <ChevronRight className="size-4 shrink-0 text-primary" aria-hidden />
    </Link>
  );
}
