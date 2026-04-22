import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { QuickNoteForm } from "@/components/quick-note-form";
import { getFocusItems, type FocusItem } from "./focus-actions";
import { RefreshFocusButton } from "./refresh-focus-button";
import { HeroEnrichTrigger } from "./hero-enrich-trigger";
import Link from "next/link";
import {
  Crosshair,
  ExternalLink,
  Calendar,
  Lock,
  GitBranch,
  CheckCircle2,
  Settings,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

// ── Data helpers ──────────────────────────────────────────────────────────────

async function getUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) redirect("/auth/login");
  return data.claims;
}

async function getProfile() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("funnel_ltd_tier, subscription_status")
    .single();
  return data;
}

async function getAllProjects() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id, name")
    .order("name", { ascending: true });
  return data || [];
}

async function getConnectedSources() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("oauth_connections")
    .select("provider");
  const providers = new Set((data || []).map((r) => r.provider));
  return {
    hasTodoist: providers.has("todoist"),
    hasGitHub: providers.has("github"),
  };
}

// ── Free/paid gate ────────────────────────────────────────────────────────────

function isPaid(profile: {
  funnel_ltd_tier?: string | null;
  subscription_status?: string | null;
} | null): boolean {
  return (
    profile?.funnel_ltd_tier === "ship" ||
    profile?.subscription_status === "active"
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SourceBadge({
  source,
  contextName,
}: {
  source: "todoist" | "github";
  contextName?: string | null;
}) {
  if (source === "todoist") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-orange-500/15 text-orange-600 border border-orange-500/20">
        Todoist
        {contextName && (
          <>
            <span className="opacity-40">·</span>
            <span className="opacity-70">{contextName}</span>
          </>
        )}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground border border-border">
      <GitBranch className="h-3 w-3" />
      GitHub
      {contextName && (
        <>
          <span className="opacity-40">·</span>
          <span>{contextName}</span>
        </>
      )}
    </span>
  );
}

function ScoreDot({ score }: { score: number }) {
  const color =
    score >= 14
      ? "bg-red-500"
      : score >= 8
      ? "bg-amber-500"
      : "bg-muted-foreground/40";
  return <span className={`inline-block h-2 w-2 rounded-full ${color}`} />;
}

function ScorePill({ score }: { score: number }) {
  const color =
    score >= 14
      ? "bg-red-500/15 text-red-600 border-red-500/20"
      : score >= 8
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
            className={`h-2 w-6 rounded-sm ${
              i <= priority ? bars[priority] : "bg-muted"
            }`}
          />
        ))}
      </div>
      <span className="text-sm font-medium">
        P{priority} · {labels[priority]}
      </span>
    </div>
  );
}

function DueChip({
  dueDate,
  isOverdue,
}: {
  dueDate: string;
  isOverdue: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${
        isOverdue
          ? "bg-red-500/15 text-red-600 border-red-500/20"
          : "bg-amber-500/10 text-amber-600 border-amber-500/20"
      }`}
    >
      <Calendar className="h-3 w-3" />
      {isOverdue
        ? "Overdue"
        : new Date(dueDate + "T00:00:00").toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}
    </span>
  );
}

function UpNextRow({ item }: { item: FocusItem }) {
  return (
    <Card className="px-4 py-3 hover:border-primary/40 transition-colors">
      <div className="flex items-center gap-3">
        <ScoreDot score={item.score} />
        <span className="font-mono text-xs text-muted-foreground tabular-nums w-8 shrink-0">
          {item.score.toFixed(1)}
        </span>
        <SourceBadge source={item.source} contextName={item.context_name} />
        <span className="flex-1 min-w-0 text-sm leading-snug truncate">
          {item.title}
        </span>
        {item.due_date && (
          <DueChip dueDate={item.due_date} isOverdue={item.is_overdue} />
        )}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </Card>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function FocusPage() {
  await getUser();

  const [profile, allProjects, { hasTodoist, hasGitHub }, items] =
    await Promise.all([
      getProfile(),
      getAllProjects(),
      getConnectedSources(),
      getFocusItems(),
    ]);

  const paid = isPaid(profile);
  const FREE_LIMIT = 3;

  const visibleItems = paid ? items : items.slice(0, FREE_LIMIT);
  const lockedItems = paid ? [] : items.slice(FREE_LIMIT, FREE_LIMIT + 3);

  const hero = visibleItems[0] ?? null;
  const upNext = visibleItems.slice(1);

  const noSources = !hasTodoist && !hasGitHub;

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <h1 className="font-mono text-4xl font-bold flex items-center gap-3">
            <Crosshair className="h-8 w-8 text-primary" />
            Focus
          </h1>
          <p className="text-muted-foreground text-lg">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <RefreshFocusButton />
      </div>

      {/* Onboarding — no sources connected */}
      {noSources && (
        <Card className="p-10 text-center space-y-4 border-dashed">
          <Crosshair className="h-10 w-10 text-muted-foreground mx-auto" />
          <div className="space-y-1">
            <p className="font-mono font-semibold text-lg">Nothing to focus on yet</p>
            <p className="text-muted-foreground text-sm max-w-sm mx-auto">
              Connect Todoist or GitHub to see your prioritised task list here.
            </p>
          </div>
          <Link href="/protected/integrations">
            <Button className="gap-2 mt-2">
              <Settings className="h-4 w-4" />
              Connect integrations
            </Button>
          </Link>
        </Card>
      )}

      {/* Sources connected but no items */}
      {!noSources && items.length === 0 && (
        <Card className="p-10 text-center space-y-3 border-dashed">
          <CheckCircle2 className="h-10 w-10 text-muted-foreground mx-auto" />
          <p className="font-mono font-semibold">All clear — no open items</p>
          <p className="text-sm text-muted-foreground">
            Sync your GitHub repos or add tasks to Todoist to see them here.
          </p>
          {hasGitHub && (
            <Link href="/protected/funnel/repos">
              <Button variant="outline" size="sm" className="gap-1.5 mt-2">
                <GitBranch className="h-3.5 w-3.5" />
                Sync issues
              </Button>
            </Link>
          )}
        </Card>
      )}

      {/* Hero card — #1 priority */}
      {hero && (
        <div className="space-y-2">
          <p className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-widest">
            Your #1 priority
          </p>
          <Card className="p-8 border-2 border-primary/25 shadow-md space-y-6">
            {/* Title + source */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <SourceBadge source={hero.source} />
                {hero.due_date && (
                  <DueChip dueDate={hero.due_date} isOverdue={hero.is_overdue} />
                )}
              </div>
              {hero.context_name && (
                <p className="text-xs font-mono text-muted-foreground">
                  {hero.context_name}
                </p>
              )}
              <h2 className="text-2xl font-semibold leading-snug">{hero.title}</h2>
            </div>

            {/* Score + AI metadata */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground w-24 shrink-0">Score</span>
                <ScorePill score={hero.score} />
              </div>
              {hero.ai_priority != null && (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground w-24 shrink-0">Priority</span>
                  <PriorityBar priority={hero.ai_priority} />
                </div>
              )}
              {hero.ai_impact_type && (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground w-24 shrink-0">Impact</span>
                  <span className="text-sm font-medium capitalize">{hero.ai_impact_type}</span>
                </div>
              )}
            </div>

            {/* AI reasoning */}
            {hero.ai_reasoning && (
              <>
                <div className="border-t border-border/60" />
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-primary">AI Analysis</span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{hero.ai_reasoning}</p>
                </div>
              </>
            )}

            {/* AI enrich trigger — GitHub issues without analysis */}
            {hero.source === "github" && !hero.ai_reasoning && hero.funnel_issue_id && (
              <>
                <div className="border-t border-border/60" />
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-primary">AI Analysis</span>
                  </div>
                  <HeroEnrichTrigger
                    funnelIssueId={hero.funnel_issue_id}
                    autoEnrich={true}
                  />
                </div>
              </>
            )}

            {/* Suggested next step */}
            {hero.ai_next_step && (
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 space-y-1">
                <p className="text-xs font-mono font-semibold text-primary uppercase tracking-wide">
                  Suggested next step
                </p>
                <p className="font-medium leading-snug">{hero.ai_next_step}</p>
              </div>
            )}

            {/* Labels */}
            {hero.labels.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {hero.labels.slice(0, 4).map((label) => (
                  <span
                    key={label}
                    className="px-1.5 py-0.5 rounded text-xs bg-accent text-muted-foreground border border-border"
                  >
                    {label}
                  </span>
                ))}
              </div>
            )}

            {/* CTA */}
            <a href={hero.url} target="_blank" rel="noopener noreferrer">
              <Button className="gap-2 w-full sm:w-auto" size="lg">
                Open task
                <ExternalLink className="h-4 w-4" />
              </Button>
            </a>
          </Card>
        </div>
      )}

      {/* Up next list */}
      {(upNext.length > 0 || lockedItems.length > 0) && (
        <div className="space-y-2">
          <p className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-widest">
            Up next
          </p>
          <div className="space-y-2">
            {upNext.map((item) => (
              <UpNextRow key={`${item.source}-${item.source_id}`} item={item} />
            ))}

            {/* Locked items for free users */}
            {lockedItems.length > 0 && (
              <div className="relative">
                <div className="space-y-2 select-none pointer-events-none">
                  {lockedItems.map((item) => (
                    <UpNextRow
                      key={`${item.source}-${item.source_id}`}
                      item={item}
                    />
                  ))}
                </div>
                <div className="absolute inset-0 backdrop-blur-sm bg-background/70 rounded-lg flex flex-col items-center justify-center gap-3">
                  <Lock className="h-5 w-5 text-muted-foreground" />
                  <p className="text-sm font-medium">
                    {items.length - FREE_LIMIT} more items
                  </p>
                  <Link href="/protected/billing">
                    <Button size="sm" className="gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      Unlock all
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick note */}
      <div className="space-y-2 border-t border-border/60 pt-6">
        <p className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-widest">
          Log what you worked on
        </p>
        <QuickNoteForm projects={allProjects} />
      </div>
    </div>
  );
}
