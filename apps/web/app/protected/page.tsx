import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { QuickNoteForm } from "@/components/quick-note-form";
import { getFocusItems, type FocusItem } from "./focus-actions";
import { RefreshFocusButton } from "./refresh-focus-button";
import { HeroEnrichTrigger } from "./hero-enrich-trigger";
import { isPaid as checkPaid, getFocusLimit } from "@/lib/gates";
import Link from "next/link";
import {
  ExternalLink,
  Calendar,
  Lock,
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
    .select("ltd_tier, subscription_status")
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
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono font-bold border border-[#1A1A1A]/20 text-[#1A1A1A]/50">
        Todoist
        {contextName && (
          <><span className="opacity-40">·</span><span className="opacity-70">{contextName}</span></>
        )}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono font-bold border border-[#1A1A1A]/20 text-[#1A1A1A]/50">
      GitHub
      {contextName && (
        <><span className="opacity-40">·</span><span>{contextName}</span></>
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
    <div className="flex items-center gap-3 py-3 border-b border-[#1A1A1A]/10 last:border-0">
      <span className="font-mono text-sm font-black text-[#C0392B] tabular-nums w-10 shrink-0">
        {item.score.toFixed(1)}
      </span>
      <SourceBadge source={item.source} contextName={item.context_name} />
      <span className="flex-1 min-w-0 text-sm leading-snug truncate text-[#1A1A1A]">
        {item.title}
      </span>
      {item.due_date && (
        <DueChip dueDate={item.due_date} isOverdue={item.is_overdue} />
      )}
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0 text-[#1A1A1A]/25 hover:text-[#C0392B] transition-colors"
      >
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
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

  const paid = checkPaid(profile);
  const FREE_LIMIT = getFocusLimit(profile);

  const visibleItems = paid ? items : items.slice(0, FREE_LIMIT);
  const lockedItems = paid ? [] : items.slice(FREE_LIMIT, FREE_LIMIT + 3);

  const hero = visibleItems[0] ?? null;
  const upNext = visibleItems.slice(1);

  const noSources = !hasTodoist && !hasGitHub;

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-[#1A1A1A] pb-5">
        <div>
          <h1 className="text-5xl font-black text-[#1A1A1A] tracking-tight leading-none">
            FOCUS
          </h1>
          <p className="font-mono text-xs text-[#1A1A1A]/30 mt-2">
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
        <div className="border-2 border-[#1A1A1A]/20 border-dashed p-10 text-center space-y-4">
          <p className="font-mono font-black text-lg text-[#1A1A1A]">Nothing to focus on yet</p>
          <p className="text-sm text-[#1A1A1A]/50 max-w-sm mx-auto">
            Connect Todoist or GitHub to see your prioritised task list here.
          </p>
          <Link
            href="/protected/settings"
            className="inline-flex items-center gap-2 bg-[#1A1A1A] text-[#F4EEE0] font-black text-sm px-6 py-2.5 hover:bg-[#C0392B] transition-colors mt-2"
          >
            Connect integrations →
          </Link>
        </div>
      )}

      {/* Sources connected but no items */}
      {!noSources && items.length === 0 && (
        <div className="border-2 border-[#1A1A1A]/20 border-dashed p-10 text-center space-y-3">
          <p className="font-mono font-black text-[#1A1A1A]">All clear — no open items</p>
          <p className="text-sm text-[#1A1A1A]/50">
            Sync your GitHub repos or add tasks to Todoist to see them here.
          </p>
          {hasGitHub && (
            <Link
              href="/protected/funnel/repos"
              className="inline-flex items-center gap-2 border-2 border-[#1A1A1A] text-[#1A1A1A] font-black text-sm px-5 py-2 hover:border-[#C0392B] hover:text-[#C0392B] transition-colors mt-2"
            >
              Sync issues →
            </Link>
          )}
        </div>
      )}

      {/* Hero block — #1 priority */}
      {hero && (
        <div className="space-y-3">
          <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest">
            Your #1 priority
          </p>
          <div className="border-l-4 border-[#C0392B] pl-6 space-y-5">
            {/* Title + source */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <SourceBadge source={hero.source} />
                {hero.due_date && (
                  <DueChip dueDate={hero.due_date} isOverdue={hero.is_overdue} />
                )}
                {hero.labels.slice(0, 3).map((label) => (
                  <span
                    key={label}
                    className="px-2 py-0.5 text-xs border border-[#1A1A1A]/20 text-[#1A1A1A]/40 font-mono"
                  >
                    {label}
                  </span>
                ))}
              </div>
              {hero.context_name && (
                <p className="font-mono text-xs text-[#1A1A1A]/30">{hero.context_name}</p>
              )}
              <h2 className="text-2xl font-black text-[#1A1A1A] leading-snug">{hero.title}</h2>
            </div>

            {/* Score + AI metadata */}
            <div className="flex flex-col gap-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-[#1A1A1A]/30 w-20 shrink-0">Score</span>
                <span className="text-5xl font-black font-mono text-[#C0392B] leading-none">{hero.score.toFixed(1)}</span>
              </div>
              {hero.ai_priority != null && (
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-[#1A1A1A]/30 w-20 shrink-0">Priority</span>
                  <PriorityBar priority={hero.ai_priority} />
                </div>
              )}
              {hero.ai_impact_type && (
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-[#1A1A1A]/30 w-20 shrink-0">Impact</span>
                  <span className="text-sm font-bold capitalize text-[#1A1A1A]">{hero.ai_impact_type}</span>
                </div>
              )}
            </div>

            {/* AI reasoning */}
            {hero.ai_reasoning && (
              <div>
                <div className="bg-[#C0392B] px-4 py-2 inline-flex items-center gap-2 mb-3">
                  <Sparkles className="h-3.5 w-3.5 text-white" />
                  <span className="text-xs font-mono font-black text-white uppercase tracking-widest">AI Analysis</span>
                </div>
                <p className="text-sm text-[#1A1A1A]/60 leading-relaxed">{hero.ai_reasoning}</p>
              </div>
            )}

            {/* AI enrich trigger */}
            {hero.source === "github" && !hero.ai_reasoning && hero.funnel_issue_id && (
              <div>
                <div className="bg-[#C0392B] px-4 py-2 inline-flex items-center gap-2 mb-3">
                  <Sparkles className="h-3.5 w-3.5 text-white" />
                  <span className="text-xs font-mono font-black text-white uppercase tracking-widest">AI Analysis</span>
                </div>
                <HeroEnrichTrigger
                  funnelIssueId={hero.funnel_issue_id}
                  autoEnrich={true}
                />
              </div>
            )}

            {/* Suggested next step */}
            {hero.ai_next_step && (
              <div className="border-l-2 border-[#C0392B]/40 pl-4 space-y-1">
                <p className="font-mono text-[10px] font-black text-[#C0392B] uppercase tracking-widest">
                  Suggested next step
                </p>
                <p className="text-sm font-medium text-[#1A1A1A] leading-snug">{hero.ai_next_step}</p>
              </div>
            )}

            {/* CTA */}
            <div className="pt-2">
            <a href={hero.url} target="_blank" rel="noopener noreferrer">
              <span className="inline-flex items-center gap-2 bg-[#1A1A1A] text-[#F4EEE0] font-black text-sm px-6 py-3 hover:bg-[#C0392B] transition-colors">
                Open task <ExternalLink className="h-4 w-4" />
              </span>
            </a>
            </div>
          </div>
        </div>
      )}

      {/* Up next list */}
      {(upNext.length > 0 || lockedItems.length > 0) && (
        <div className="space-y-2">
          <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest">
            Up next
          </p>
          <div className="border-t-2 border-[#1A1A1A]/10">
            {upNext.map((item) => (
              <UpNextRow key={`${item.source}-${item.source_id}`} item={item} />
            ))}

            {/* Locked items for free users */}
            {lockedItems.length > 0 && (
              <div className="relative">
                <div className="select-none pointer-events-none">
                  {lockedItems.map((item) => (
                    <UpNextRow
                      key={`${item.source}-${item.source_id}`}
                      item={item}
                    />
                  ))}
                </div>
                <div className="absolute inset-0 backdrop-blur-sm bg-[#F4EEE0]/70 flex flex-col items-center justify-center gap-3">
                  <Lock className="h-5 w-5 text-[#1A1A1A]/30" />
                  <p className="text-sm font-black text-[#1A1A1A]">
                    {items.length - FREE_LIMIT} more items
                  </p>
                  <Link
                    href="/protected/settings"
                    className="bg-[#1A1A1A] text-[#F4EEE0] font-black text-xs px-4 py-2 hover:bg-[#C0392B] transition-colors"
                  >
                    Unlock all →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick note */}
      <div className="space-y-3 border-t-2 border-[#1A1A1A]/10 pt-6">
        <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest">
          Log what you worked on
        </p>
        <QuickNoteForm projects={allProjects} />
      </div>
    </div>
  );
}
