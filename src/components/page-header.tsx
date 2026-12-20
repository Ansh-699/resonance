import { BookOpen, ThumbsUp } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  className,
}: {
  title: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between border-b px-4 py-4",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
         <Button variant="outline" size="sm" asChild>
            <Link href="https://github.com/Ansh-699/resonance/issues/new" aria-label="Feedback" target="_blank" rel="noreferrer">
              <ThumbsUp />
              <span className="hidden lg:block">Feedback</span>
            </Link>
         </Button>
         <Button variant="outline" size="sm" asChild>
          <Link href="https://github.com/Ansh-699/resonance/tree/main/docs" aria-label="Docs" target="_blank" rel="noreferrer">
            <BookOpen />
            <span className="hidden lg:block">Docs</span>
          </Link>
        </Button>
      </div>
    </div>
  );
};
