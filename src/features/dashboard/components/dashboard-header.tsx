"use client";

import { BookOpen, ThumbsUp } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export function DashboardHeader() {


  return (
    <div className="flex items-start justify-between">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Rehearsal studio</h1>
        <p className="text-sm text-muted-foreground">Start a script or choose a practice read below.</p>
      </div>

      <div className="lg:flex items-center gap-3 hidden">
        <Button variant="outline" size="sm" asChild>
          <Link href="https://github.com/Ansh-699/resonance/issues/new" aria-label="Feedback" target="_blank" rel="noreferrer">
            <ThumbsUp />
            <span className="hidden lg:block">Feedback</span>
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/guide" aria-label="Docs" >
            <BookOpen />
            <span className="hidden lg:block">Docs</span>
          </Link>
        </Button>
      </div>

      
    </div>
  );
};
