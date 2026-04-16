import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FileText, GitCommit, StickyNote, CheckSquare, ListTodo, GitBranch } from "lucide-react";
import Link from "next/link";
import { RecapController } from "./recap-controller";
import { getEvidenceCounts, getRecapProfile, getProjects } from "./actions";
import { getPeriodDates, type RecapPeriod } from "./constants";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PERIODS: { value: RecapPeriod; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "this-week", label: "This Week" },
  { value: "this-month", label: "This Month" },
];

async function getUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) redirect("/auth/login");
  return data.claims;
}

export default async function RecapPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; project?: string }>;
}) {
  await getUser();

  const params = await searchParams;
  const period = (
    ["today", "this-week", "this-month"].includes(params.period ?? "")
      ? params.period
      : "this-week"
  ) as RecapPeriod;

  const projectId = params.project ?? undefined;

  const [evidence, profile, projects] = await Promise.all([
    getEvidenceCounts(period, projectId),
    getRecapProfile(),
    getProjects(),
  ]);

  const isPaid =
    profile?.funnel_ltd_tier === "ship" ||
    profile?.subscription_status === "active";

  const usageCount = profile?.summaries_used_this_period ?? 0;
  const usageLimit = isPaid ? 50 : 3;

  const { label: periodLabel } = getPeriodDates(period);

  const totalEvidence =
    evidence.notes + evidence.commits + evidence.closedIssues;

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="space-y-0.5">
        <h1 className="font-mono text-4xl font-bold flex items-center gap-3">
          <FileText className="h-8 w-8 text-primary" />
          Recap
        </h1>
        <p className="text-muted-foreground text-lg">
          Turn your work into a shareable update.
        </p>
      </div>

      {/* Period picker */}
      <div className="flex gap-1 p-1 rounded-lg bg-muted w-fit">
        {PERIODS.map(({ value, label }) => (
          <Link
            key={value}
            href={projectId ? `?period=${value}&project=${projectId}` : `?period=${value}`}
            className={cn(
              "px-4 py-1.5 rounded-md text-sm font-medium transition-colors",
              period === value
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </Link>
        ))}
      </div>

      {/* Project filter pills — only shown when user has projects */}
      {projects.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link
            href={`?period=${period}`}
            className={cn(
              "px-3 py-1 rounded-full text-xs font-medium border transition-colors",
              !projectId
                ? "bg-foreground text-background border-foreground"
                : "bg-muted text-muted-foreground border-border hover:border-foreground/40 hover:text-foreground"
            )}
          >
            All projects
          </Link>
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`?period=${period}&project=${p.id}`}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-medium border transition-colors",
                projectId === p.id
                  ? "bg-foreground text-background border-foreground"
                  : "bg-muted text-muted-foreground border-border hover:border-foreground/40 hover:text-foreground"
              )}
            >
              {p.name}
            </Link>
          ))}
        </div>
      )}

      {/* Evidence counts */}
      <div className="space-y-2">
        <p className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-widest">
          Evidence — {periodLabel}
        </p>
        <div className="flex flex-wrap gap-3">
          <EvidencePill
            icon={StickyNote}
            count={evidence.notes}
            label="note"
          />
          <EvidencePill
            icon={GitCommit}
            count={evidence.commits}
            label="commit"
          />
          <EvidencePill
            icon={CheckSquare}
            count={evidence.closedIssues}
            label="closed issue"
          />
          {evidence.todoistConnected && (
            <EvidencePill
              icon={ListTodo}
              count={null}
              label="Todoist connected"
            />
          )}
        </div>
        {totalEvidence === 0 && !evidence.todoistConnected && (
          <p className="text-sm text-muted-foreground pt-1">
            No recorded activity for this period. You can still generate a recap
            — it will be brief.
          </p>
        )}
        {projectId && evidence.commits === 0 && evidence.closedIssues === 0 && (
          <p className="text-sm text-muted-foreground pt-1 flex items-center gap-1.5">
            <GitBranch className="h-3.5 w-3.5 shrink-0" />
            No repos assigned to this project.{" "}
            <Link href="/protected/funnel/repos" className="text-primary hover:underline">
              Assign repos
            </Link>{" "}
            to scope GitHub data.
          </p>
        )}
      </div>

      {/* Divider */}
      <div className="border-t border-border/60" />

      {/* Format buttons + result */}
      <div className="space-y-2">
        <p className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-widest">
          Choose a format
        </p>
        <RecapController
          period={period}
          evidence={evidence}
          isPaid={isPaid}
          usageCount={usageCount}
          usageLimit={usageLimit}
          projectId={projectId}
        />
      </div>
    </div>
  );
}

function EvidencePill({
  icon: Icon,
  count,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  count: number | null;
  label: string;
}) {
  const hasActivity = count === null || count > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border",
        hasActivity
          ? "bg-primary/8 text-foreground border-primary/20"
          : "bg-muted text-muted-foreground border-border opacity-60"
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {count !== null ? (
        <>
          <span className="font-mono font-bold">{count}</span>{" "}
          {count === 1 ? label : `${label}s`}
        </>
      ) : (
        label
      )}
    </span>
  );
}
