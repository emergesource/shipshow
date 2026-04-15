"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, Trash2 } from "lucide-react";
import { syncFunnelRepo, removeFunnelRepo } from "./actions";

interface FunnelRepoActionsProps {
  funnelRepoId: string;
}

export function SyncFunnelRepoButton({ funnelRepoId }: FunnelRepoActionsProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSync() {
    setLoading(true);
    setMessage(null);
    setError(null);
    const result = await syncFunnelRepo(funnelRepoId);
    if (result.error) {
      setError(result.error);
    } else {
      setMessage(`Synced ${result.count ?? 0} issue${result.count === 1 ? "" : "s"}`);
      setTimeout(() => setMessage(null), 3000);
    }
    setLoading(false);
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        onClick={handleSync}
        disabled={loading}
        className="gap-1.5"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <RefreshCw className="h-3.5 w-3.5" />
        )}
        Sync
      </Button>
      {message && <span className="text-xs text-primary font-mono">{message}</span>}
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}

export function RemoveFunnelRepoButton({ funnelRepoId }: FunnelRepoActionsProps) {
  const [loading, setLoading] = useState(false);

  async function handleRemove() {
    if (!confirm("Remove this repository from your funnel? Issues will be deleted.")) return;
    setLoading(true);
    await removeFunnelRepo(funnelRepoId);
    setLoading(false);
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={handleRemove}
      disabled={loading}
      className="gap-1.5 text-muted-foreground hover:text-destructive"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Trash2 className="h-3.5 w-3.5" />
      )}
    </Button>
  );
}
