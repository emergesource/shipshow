import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { GitCommit, StickyNote, CheckSquare, ListTodo, GitBranch } from "lucide-react";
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
    profile?.ltd_tier === "ship" ||
    profile?.subscription_status === "active";

  const usageCount = profile?.summaries_used_this_period ?? 0;
  const usageLimit = isPaid ? 50 : 3;

  const { label: periodLabel } = getPeriodDates(period);

  const totalEvidence =
    evidence.notes + evidence.commits + evidence.closedIssues;

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="border-b-2 border-[#1A1A1A] pb-5">
        <h1 className="text-5xl font-black text-[#1A1A1A] tracking-tight leading-none">
          RECAP
        </h1>
        <p className="font-mono text-xs text-[#1A1A1A]/30 mt-2">
          Turn your work into a shareable update.
        </p>
      </div>

      {/* Period picker */}
      <div className="flex border-2 border-[#1A1A1A] w-fit">
        {PERIODS.map(({ value, label }) => (
          <Link
            key={value}
            href={projectId ? `?period=${value}&project=${projectId}` : `?period=${value}`}
            className={cn(
              "px-5 py-2 text-sm font-black font-mono transition-colors border-r-2 last:border-r-0 border-[#1A1A1A]",
              period === value
                ? "bg-[#1A1A1A] text-[#F4EEE0]"
                : "text-[#1A1A1A]/40 hover:text-[#1A1A1A] hover:bg-[#1A1A1A]/5"
            )}
          >
            {label}
          </Link>
        ))}
      </div>

      {/* Project filter pills */}
      {projects.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link
            href={`?period=${period}`}
            className={cn(
              "px-3 py-1 text-xs font-mono font-black border-2 transition-colors",
              !projectId
                ? "bg-[#C0392B] text-white border-[#C0392B]"
                : "border-[#1A1A1A]/20 text-[#1A1A1A]/50 hover:border-[#1A1A1A] hover:text-[#1A1A1A]"
            )}
          >
            All projects
          </Link>
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`?period=${period}&project=${p.id}`}
              className={cn(
                "px-3 py-1 text-xs font-mono font-black border-2 transition-colors",
                projectId === p.id
                  ? "bg-[#C0392B] text-white border-[#C0392B]"
                  : "border-[#1A1A1A]/20 text-[#1A1A1A]/50 hover:border-[#1A1A1A] hover:text-[#1A1A1A]"
              )}
            >
              {p.name}
            </Link>
          ))}
        </div>
      )}

      {/* Evidence counts */}
      <div className="space-y-3">
        <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest">
          Evidence — {periodLabel}
        </p>
        <div className="flex flex-wrap gap-2">
          <EvidencePill icon={StickyNote} count={evidence.notes} label="note" />
          <EvidencePill icon={GitCommit} count={evidence.commits} label="commit" />
          <EvidencePill icon={CheckSquare} count={evidence.closedIssues} label="closed issue" />
          {evidence.todoistConnected && (
            <EvidencePill icon={ListTodo} count={null} label="Todoist connected" />
          )}
        </div>
        {totalEvidence === 0 && !evidence.todoistConnected && (
          <p className="text-sm text-[#1A1A1A]/40 pt-1">
            No recorded activity for this period. You can still generate a recap — it will be brief.
          </p>
        )}
        {projectId && evidence.commits === 0 && evidence.closedIssues === 0 && (
          <p className="text-sm text-[#1A1A1A]/40 pt-1 flex items-center gap-1.5">
            <GitBranch className="h-3.5 w-3.5 shrink-0" />
            No repos assigned to this project.{" "}
            <Link href="/protected/funnel/repos" className="text-[#C0392B] hover:underline font-bold">
              Assign repos
            </Link>{" "}
            to scope GitHub data.
          </p>
        )}
      </div>

      {/* Divider */}
      <div className="border-t-2 border-[#1A1A1A]/10" />

      {/* Format buttons + result */}
      <div className="space-y-3">
        <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest">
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
        "inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono font-bold border-2",
        hasActivity
          ? "border-[#1A1A1A]/20 text-[#1A1A1A]"
          : "border-[#1A1A1A]/10 text-[#1A1A1A]/25"
      )}
    >
      {count !== null ? (
        <>
          <span className={hasActivity ? "text-[#C0392B]" : ""}>{count}</span>{" "}
          {count === 1 ? label : `${label}s`}
        </>
      ) : (
        label
      )}
    </span>
  );
}
