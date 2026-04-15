import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, GitBranch, MessageSquare, ExternalLink, Sparkles, Crosshair } from "lucide-react";
import Link from "next/link";
import { FunnelFilters } from "./funnel-filters";
import { EnrichButton } from "./enrich-button";
import { Suspense } from "react";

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
    .select("id, full_name")
    .order("full_name");
  return data || [];
}

async function getFunnelIssues(repoFilter?: string, typeFilter?: string) {
  const supabase = await createClient();

  let query = supabase
    .from("funnel_issues")
    .select(`
      id,
      title,
      body,
      labels,
      comments_count,
      is_bug,
      is_feature,
      state,
      score,
      created_at_github,
      updated_at_github,
      funnel_repo_id,
      funnel_repos!inner ( id, name, full_name, owner ),
      funnel_issue_ai ( priority, impact_type, reasoning, suggested_next_step )
    `)
    .order("score", { ascending: false })
    .limit(100);

  if (repoFilter) {
    query = query.eq("funnel_repo_id", repoFilter);
  }

  if (typeFilter === "bug") {
    query = query.eq("is_bug", true);
  } else if (typeFilter === "feature") {
    query = query.eq("is_feature", true);
  }

  const { data, error } = await query;
  if (error) console.error("Error fetching funnel issues:", error);
  return data || [];
}

function ScorePill({ score }: { score: number }) {
  const color =
    score >= 8 ? "bg-red-500/15 text-red-600" :
    score >= 4 ? "bg-amber-500/15 text-amber-600" :
    "bg-muted text-muted-foreground";

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono font-medium ${color}`}>
      {score.toFixed(1)}
    </span>
  );
}

function LabelBadge({ name, isBug, isFeature }: { name: string; isBug?: boolean; isFeature?: boolean }) {
  const bugStyle = "bg-red-500/10 text-red-600 border-red-500/20";
  const featureStyle = "bg-blue-500/10 text-blue-600 border-blue-500/20";
  const defaultStyle = "bg-accent text-muted-foreground border-border";

  const style = isBug ? bugStyle : isFeature ? featureStyle : defaultStyle;

  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs border ${style}`}>
      {name}
    </span>
  );
}

function AIPriorityBadge({ priority }: { priority: number }) {
  const colors = ["", "bg-muted", "bg-muted", "bg-amber-500/15 text-amber-600", "bg-orange-500/15 text-orange-600", "bg-red-500/15 text-red-600"];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${colors[priority] ?? "bg-muted"}`}>
      <Sparkles className="h-3 w-3" />
      P{priority}
    </span>
  );
}

interface PageProps {
  searchParams: Promise<{ repo?: string; type?: string }>;
}

export default async function FunnelInboxPage({ searchParams }: PageProps) {
  await getUser();
  const { repo: repoFilter, type: typeFilter } = await searchParams;

  const [repos, issues] = await Promise.all([
    getFunnelRepos(),
    getFunnelIssues(repoFilter, typeFilter),
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="font-mono text-4xl font-bold">Issue Funnel</h1>
          <p className="text-xl text-muted-foreground">
            {issues.length} issue{issues.length === 1 ? "" : "s"} · sorted by priority score
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/protected/funnel/repos">
            <Button variant="outline" size="sm" className="gap-2">
              <GitBranch className="h-3.5 w-3.5" />
              Manage Repos
            </Button>
          </Link>
          <Link href="/protected/funnel/focus">
            <Button size="sm" className="gap-2">
              <Crosshair className="h-3.5 w-3.5" />
              Focus
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      {repos.length > 0 && (
        <Suspense>
          <FunnelFilters
            repos={repos}
            currentRepo={repoFilter ?? ""}
            currentType={typeFilter ?? ""}
          />
        </Suspense>
      )}

      {/* Empty states */}
      {repos.length === 0 && (
        <Card className="p-12 text-center space-y-3">
          <Target className="h-10 w-10 text-muted-foreground mx-auto" />
          <p className="font-mono font-medium">No repositories tracked yet</p>
          <p className="text-sm text-muted-foreground">
            Add a GitHub repository to start aggregating and prioritising issues.
          </p>
          <Link href="/protected/funnel/repos">
            <Button className="gap-2 mt-2">
              <GitBranch className="h-4 w-4" />
              Add Repository
            </Button>
          </Link>
        </Card>
      )}

      {repos.length > 0 && issues.length === 0 && (
        <Card className="p-12 text-center space-y-3">
          <Target className="h-10 w-10 text-muted-foreground mx-auto" />
          <p className="font-mono font-medium">No issues found</p>
          <p className="text-sm text-muted-foreground">
            Try syncing your repositories or adjusting the filters.
          </p>
        </Card>
      )}

      {/* Issues list */}
      {issues.length > 0 && (
        <div className="space-y-3">
          {issues.map((issue) => {
            const labels = Array.isArray(issue.labels) ? issue.labels : [];
            const ai = Array.isArray(issue.funnel_issue_ai)
              ? issue.funnel_issue_ai[0]
              : issue.funnel_issue_ai;
            const repo = issue.funnel_repos as { id: string; name: string; full_name: string; owner: string };
            const githubUrl = `https://github.com/${repo.full_name}/issues`;

            return (
              <Card key={issue.id} className="p-5 hover:border-primary/50 transition-colors">
                <div className="space-y-3">
                  {/* Top row: title + score */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-muted-foreground">
                          {repo.full_name}
                        </span>
                        {ai?.priority && <AIPriorityBadge priority={ai.priority} />}
                      </div>
                      <p className="font-medium leading-snug">{issue.title}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <ScorePill score={issue.score ?? 0} />
                      <a
                        href={githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                  </div>

                  {/* Labels */}
                  {labels.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {labels.map((label: { name: string }) => (
                        <LabelBadge
                          key={label.name}
                          name={label.name}
                          isBug={issue.is_bug && (label.name.toLowerCase() === "bug" || label.name.toLowerCase() === "type:bug")}
                          isFeature={issue.is_feature && (label.name.toLowerCase() === "feature" || label.name.toLowerCase() === "enhancement")}
                        />
                      ))}
                    </div>
                  )}

                  {/* AI reasoning */}
                  {ai?.reasoning && (
                    <div className="flex items-start gap-2 p-3 rounded-md bg-accent/40 border border-border/50">
                      <Sparkles className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                      <div className="space-y-0.5 text-sm">
                        <p className="text-muted-foreground">{ai.reasoning}</p>
                        {ai.suggested_next_step && (
                          <p className="text-foreground font-medium text-xs">
                            Next: {ai.suggested_next_step}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Footer stats */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {issue.comments_count > 0 && (
                        <span className="flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" />
                          {issue.comments_count} comment{issue.comments_count === 1 ? "" : "s"}
                        </span>
                      )}
                      {issue.updated_at_github && (
                        <span>
                          Updated {new Date(issue.updated_at_github).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <EnrichButton
                      funnelIssueId={issue.id}
                      alreadyEnriched={!!ai}
                    />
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
