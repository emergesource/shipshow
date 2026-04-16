"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, Trash2 } from "lucide-react";
import { syncFunnelRepo, removeFunnelRepo, assignRepoToProject, syncAllFunnelRepos } from "./actions";

export function SyncAllButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSyncAll() {
    setLoading(true);
    setMessage(null);
    const result = await syncAllFunnelRepos();
    if (result.failed && result.failed > 0) {
      setMessage(`Synced ${result.total! - result.failed} / ${result.total}`);
    } else {
      setMessage(`All ${result.total} repos synced`);
    }
    setLoading(false);
    setTimeout(() => setMessage(null), 4000);
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        onClick={handleSyncAll}
        disabled={loading}
        className="gap-1.5"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <RefreshCw className="h-3.5 w-3.5" />
        )}
        Sync All
      </Button>
      {message && <span className="text-xs text-primary font-mono">{message}</span>}
    </div>
  );
}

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

interface AssignProjectSelectProps {
  funnelRepoId: string;
  currentProjectId: string | null;
  projects: Array<{ id: string; name: string }>;
}

export function AssignProjectSelect({
  funnelRepoId,
  currentProjectId,
  projects,
}: AssignProjectSelectProps) {
  const [value, setValue] = useState(currentProjectId ?? "");
  const [saving, setSaving] = useState(false);

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newVal = e.target.value;
    setValue(newVal);
    setSaving(true);
    await assignRepoToProject(funnelRepoId, newVal || null);
    setSaving(false);
  }

  if (projects.length === 0) return null;

  return (
    <div className="flex items-center gap-1.5">
      <select
        value={value}
        onChange={handleChange}
        disabled={saving}
        className="text-xs border border-border rounded-md px-2 py-1.5 bg-background text-foreground h-8 focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-60"
      >
        <option value="">No project</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {saving && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
    </div>
  );
}
