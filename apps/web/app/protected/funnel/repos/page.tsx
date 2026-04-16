import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { GitBranch, RefreshCw } from "lucide-react";
import { AddFunnelRepoButton } from "./add-repo-button";
import { SyncFunnelRepoButton, RemoveFunnelRepoButton, AssignProjectSelect, SyncAllButton } from "./repo-actions";

export const dynamic = "force-dynamic";

async function getUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) redirect("/auth/login");
  return data.claims;
}

async function getFunnelRepos() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("funnel_repos")
    .select("id, name, full_name, owner, github_repo_id, last_synced_at, project_id, funnel_issues(count)")
    .order("created_at", { ascending: false });
  return data || [];
}

async function getProjects() {
  const supabase = await createClient();
  const { data } = await supabase.from("projects").select("id, name").order("name");
  return data || [];
}

export default async function FunnelReposPage() {
  await getUser();
  const [repos, projects] = await Promise.all([getFunnelRepos(), getProjects()]);

  const existingRepoIds = repos
    .map((r) => r.github_repo_id)
    .filter((id): id is number => id !== null);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="font-mono text-4xl font-bold">Funnel Repos</h1>
          <p className="text-xl text-muted-foreground">
            Repositories tracked in your issue funnel
          </p>
        </div>
        <div className="flex items-center gap-2">
          {repos.length > 0 && <SyncAllButton />}
          <AddFunnelRepoButton existingRepoIds={existingRepoIds} />
        </div>
      </div>

      {repos.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <GitBranch className="h-10 w-10 text-muted-foreground mx-auto" />
          <p className="font-mono font-medium">No repositories yet</p>
          <p className="text-sm text-muted-foreground">
            Add a GitHub repository to start aggregating issues into your funnel.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {repos.map((repo) => {
            const issueCount = (repo.funnel_issues as any)?.[0]?.count ?? 0;
            const lastSynced = repo.last_synced_at
              ? new Date(repo.last_synced_at).toLocaleString()
              : "Never";

            return (
              <Card key={repo.id} className="p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1 flex-1 min-w-0">
                    <h3 className="font-mono font-semibold flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-muted-foreground shrink-0" />
                      {repo.full_name}
                    </h3>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{issueCount} issue{issueCount === 1 ? "" : "s"}</span>
                      <span className="flex items-center gap-1">
                        <RefreshCw className="h-3 w-3" />
                        Last synced: {lastSynced}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <AssignProjectSelect
                      funnelRepoId={repo.id}
                      currentProjectId={repo.project_id ?? null}
                      projects={projects}
                    />
                    <SyncFunnelRepoButton funnelRepoId={repo.id} />
                    <RemoveFunnelRepoButton funnelRepoId={repo.id} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
