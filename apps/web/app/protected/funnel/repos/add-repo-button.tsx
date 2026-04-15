"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Loader2, GitBranch, ExternalLink } from "lucide-react";
import { addFunnelRepo, fetchGitHubReposForFunnel, GitHubRepo } from "./actions";

interface AddFunnelRepoButtonProps {
  existingRepoIds: number[];
}

export function AddFunnelRepoButton({ existingRepoIds }: AddFunnelRepoButtonProps) {
  const [open, setOpen] = useState(false);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleOpen(isOpen: boolean) {
    setOpen(isOpen);
    if (isOpen && repos.length === 0) {
      setLoading(true);
      setError(null);
      const result = await fetchGitHubReposForFunnel();
      if (result.error) {
        setError(result.error);
      } else {
        setRepos(result.repos);
      }
      setLoading(false);
    }
  }

  async function handleAdd(repo: GitHubRepo) {
    setAdding(repo.id);
    const result = await addFunnelRepo(repo);
    if (result.error) {
      setError(result.error);
    } else {
      setOpen(false);
    }
    setAdding(null);
  }

  const availableRepos = repos.filter((r) => !existingRepoIds.includes(r.id));

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Add Repository
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Add Repository to Funnel</DialogTitle>
          <DialogDescription>
            Select a GitHub repository to track issues in your funnel.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-2 pt-2">
          {loading && (
            <div className="flex items-center justify-center py-8 text-muted-foreground gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading repositories…
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          {!loading && !error && availableRepos.length === 0 && (
            <p className="text-sm text-muted-foreground py-4 text-center">
              {repos.length === 0
                ? "No GitHub repositories found."
                : "All your repositories are already in the funnel."}
            </p>
          )}

          {availableRepos.map((repo) => (
            <div
              key={repo.id}
              className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors"
            >
              <div className="space-y-0.5 flex-1 min-w-0">
                <p className="font-mono text-sm font-medium flex items-center gap-1.5 truncate">
                  <GitBranch className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  {repo.full_name}
                </p>
                {repo.description && (
                  <p className="text-xs text-muted-foreground truncate">{repo.description}</p>
                )}
              </div>
              <Button
                size="sm"
                variant="outline"
                className="ml-3 shrink-0"
                disabled={adding === repo.id}
                onClick={() => handleAdd(repo)}
              >
                {adding === repo.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  "Add"
                )}
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
