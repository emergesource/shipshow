"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { enrichIssueWithAI } from "@/app/protected/funnel/actions";

interface HeroEnrichTriggerProps {
  funnelIssueId: string;
  autoEnrich: boolean;
}

export function HeroEnrichTrigger({ funnelIssueId, autoEnrich }: HeroEnrichTriggerProps) {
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
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        Generating AI analysis…
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button
        onClick={handleEnrich}
        disabled={loading}
        variant="outline"
        size="sm"
        className="gap-2"
      >
        <Sparkles className="h-3.5 w-3.5" />
        {error ? "Retry AI Analysis" : "Enrich with AI"}
      </Button>
    </div>
  );
}
