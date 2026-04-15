"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { enrichIssueWithAI } from "./actions";

interface EnrichButtonProps {
  funnelIssueId: string;
  alreadyEnriched: boolean;
}

export function EnrichButton({ funnelIssueId, alreadyEnriched }: EnrichButtonProps) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(alreadyEnriched);
  const [error, setError] = useState<string | null>(null);

  async function handleEnrich() {
    setLoading(true);
    setError(null);
    const result = await enrichIssueWithAI(funnelIssueId);
    if (result.error) {
      setError(result.error);
    } else {
      setDone(true);
    }
    setLoading(false);
  }

  if (done && !error) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-primary font-mono">
        <Sparkles className="h-3 w-3" />
        Enriched
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        variant="ghost"
        onClick={handleEnrich}
        disabled={loading}
        className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-primary"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Sparkles className="h-3.5 w-3.5" />
        )}
        {loading ? "Enriching…" : "Enrich with AI"}
      </Button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
