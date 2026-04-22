import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, ExternalLink, Sparkles, MessageSquare, ChevronLeft, Crosshair } from "lucide-react";
import Link from "next/link";
import { FocusEnrichTrigger } from "./focus-enrich-trigger";

export const dynamic = "force-dynamic";

async function getUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) redirect("/auth/login");
  return data.claims;
}

async function getTopFocusIssue() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("funnel_issues")
    .select(`
      id,
      title,
      body,
      labels,
      comments_count,
      is_bug,
      is_feature,
      score,
      updated_at_github,
      funnel_repos!inner ( id, name, full_name, owner ),
      funnel_issue_ai ( priority, impact_type, reasoning, suggested_next_step, generated_at )
    `)
    .order("score", { ascending: false })
    .limit(1)
    .single();

  if (error) return null;
  return data;
}

function ScorePill({ score }: { score: number }) {
  const color =
    score >= 8
      ? "bg-red-500/15 text-red-600 border-red-500/20"
      : score >= 4
      ? "bg-amber-500/15 text-amber-600 border-amber-500/20"
      : "bg-muted text-muted-foreground border-border";

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-mono font-bold border ${color}`}
    >
      {score.toFixed(1)}
    </span>
  );
}

function PriorityBar({ priority }: { priority: number }) {
  const labels = ["", "Very Low", "Low", "Medium", "High", "Critical"];
  const bars = [
    "bg-muted",
    "bg-muted",
    "bg-muted",
    "bg-amber-500",
    "bg-orange-500",
    "bg-red-500",
  ];

  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-2 w-6 rounded-sm ${i <= priority ? bars[priority] : "bg-muted"}`}
          />
        ))}
      </div>
      <span className="text-sm font-medium">P{priority} · {labels[priority]}</span>
    </div>
  );
}

export default async function FunnelFocusPage() {
  await getUser();
  const issue = await getTopFocusIssue();

  const repo = issue?.funnel_repos as
    | { id: string; name: string; full_name: string; owner: string }
    | undefined;

  const ai = Array.isArray(issue?.funnel_issue_ai)
    ? issue!.funnel_issue_ai[0]
    : issue?.funnel_issue_ai;

  const labels = Array.isArray(issue?.labels) ? issue!.labels : [];

  // We need an issue number to build the direct GitHub URL.
  // The github_issue_number isn't in the select above; link to the issues list as fallback.
  const githubUrl = repo ? `https://github.com/${repo.full_name}/issues` : "#";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back link */}
      <Link
        href="/protected/funnel"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to Funnel
      </Link>

      {/* Page header */}
      <div className="space-y-1">
        <h1 className="font-mono text-4xl font-bold flex items-center gap-3">
          <Crosshair className="h-8 w-8 text-primary" />
          Focus
        </h1>
        <p className="text-xl text-muted-foreground">
          Your single highest-priority task right now.
        </p>
      </div>

      {/* No issue state */}
      {!issue && (
        <Card className="p-12 text-center space-y-4">
          <Target className="h-10 w-10 text-muted-foreground mx-auto" />
          <p className="font-mono font-medium">No issues in funnel yet</p>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Add repositories to your funnel to start tracking issues.
          </p>
          <Link href="/protected/funnel">
            <Button className="mt-2 gap-2">
              Go to Inbox
            </Button>
          </Link>
        </Card>
      )}

      {/* Focus card */}
      {issue && repo && (
        <Card className="p-8 space-y-6 border-primary/30 shadow-md">
          {/* Issue title + repo */}
          <div className="space-y-2">
            <span className="text-xs font-mono text-muted-foreground">{repo.full_name}</span>
            <h2 className="text-2xl font-semibold leading-snug">{issue.title}</h2>
          </div>

          {/* Score + priority */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground w-24 shrink-0">Score</span>
              <ScorePill score={issue.score ?? 0} />
            </div>
            {ai && (
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground w-24 shrink-0">Priority</span>
                <PriorityBar priority={ai.priority} />
              </div>
            )}
            {ai?.impact_type && (
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground w-24 shrink-0">Impact</span>
                <span className="text-sm font-medium capitalize">{ai.impact_type}</span>
              </div>
            )}
            {issue.comments_count > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground w-24 shrink-0">Activity</span>
                <span className="flex items-center gap-1 text-sm text-muted-foreground">
                  <MessageSquare className="h-3.5 w-3.5" />
                  {issue.comments_count} comment{issue.comments_count === 1 ? "" : "s"}
                </span>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-border/60" />

          {/* AI reasoning — or enrich trigger */}
          {ai ? (
            <>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold text-primary">AI Analysis</span>
                </div>
                <p className="text-muted-foreground leading-relaxed">{ai.reasoning}</p>
              </div>

              {/* Suggested next step */}
              {ai.suggested_next_step && (
                <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 space-y-1">
                  <p className="text-xs font-mono font-semibold text-primary uppercase tracking-wide">
                    Suggested next step
                  </p>
                  <p className="font-medium leading-snug">{ai.suggested_next_step}</p>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-primary">AI Analysis</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Generating analysis to explain why this issue matters…
              </p>
              <FocusEnrichTrigger funnelIssueId={issue.id} autoEnrich={true} />
            </div>
          )}

          {/* Labels */}
          {labels.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {labels.map((label: { name: string }) => (
                <span
                  key={label.name}
                  className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-accent text-muted-foreground border border-border"
                >
                  {label.name}
                </span>
              ))}
            </div>
          )}

          {/* CTA */}
          <a href={githubUrl} target="_blank" rel="noopener noreferrer">
            <Button className="w-full gap-2" size="lg">
              <ExternalLink className="h-4 w-4" />
              Open on GitHub
            </Button>
          </a>

          {/* Enriched at */}
          {ai?.generated_at && (
            <p className="text-center text-xs text-muted-foreground">
              AI analysis from{" "}
              {new Date(ai.generated_at).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
