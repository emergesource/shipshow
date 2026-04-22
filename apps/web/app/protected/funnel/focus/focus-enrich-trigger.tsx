"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { enrichIssueWithAI } from "../actions";

interface FocusEnrichTriggerProps {
  funnelIssueId: string;
  autoEnrich: boolean;
}

export function FocusEnrichTrigger({ funnelIssueId, autoEnrich }: FocusEnrichTriggerProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleEnrich() {
    setLoading(true);
    setError(null);
    const result = await enrichIssueWithAI(funnelIssueId);
    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else {
      router.refresh();
    }
  }

  useEffect(() => {
    if (autoEnrich) {
      handleEnrich();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className="text-sm">Generating AI analysis…</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
      <Button
        onClick={handleEnrich}
        disabled={loading}
        className="gap-2"
        variant="outline"
      >
        <Sparkles className="h-4 w-4" />
        {error ? "Retry AI Analysis" : "Enrich with AI"}
      </Button>
    </div>
  );
}
