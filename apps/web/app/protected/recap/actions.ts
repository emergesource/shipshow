"use server";

import { createClient } from "@/lib/supabase/server";
import { getPeriodDates } from "./constants";
export type { RecapPeriod, RecapFormat } from "./constants";

export interface EvidenceCounts {
  notes: number;
  commits: number;
  closedIssues: number;
  todoistConnected: boolean;
  todoistTasks: number;
}

export interface RecapResult {
  text: string;
  format: RecapFormat;
  error?: string;
}

// ── Evidence gathering ────────────────────────────────────────────────────────

export async function getEvidenceCounts(
  period: RecapPeriod
): Promise<EvidenceCounts> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      notes: 0,
      commits: 0,
      closedIssues: 0,
      todoistConnected: false,
      todoistTasks: 0,
    };
  }

  const { start, end } = getPeriodDates(period);
  const startISO = start.toISOString();
  const endISO = end.toISOString();

  const [notesRes, commitsRes, issuesRes, todoistRes, todoistTasksRes] =
    await Promise.all([
      // Notes written in period (RLS scopes to user's projects)
      supabase
        .from("notes")
        .select("id", { count: "exact", head: true })
        .gte("created_at", startISO)
        .lte("created_at", endISO),

      // Commits in period (RLS scopes to user's repositories)
      supabase
        .from("commits")
        .select("id", { count: "exact", head: true })
        .gte("committed_at", startISO)
        .lte("committed_at", endISO),

      // Closed GitHub issues in period (RLS scopes to user's funnel_repos)
      supabase
        .from("funnel_issues")
        .select("id", { count: "exact", head: true })
        .eq("state", "closed")
        .gte("updated_at", startISO)
        .lte("updated_at", endISO),

      // Is Todoist connected?
      supabase
        .from("oauth_connections")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("provider", "todoist"),

      // Todoist active tasks (RLS scoped via funnel_repos → not applicable;
      // Todoist tasks live externally — we count from compute-focus cache or skip.
      // For now, active tasks from oauth_connections existence is enough for display.)
      Promise.resolve({ count: 0 }),
    ]);

  const todoistConnected = (todoistRes.count ?? 0) > 0;

  // If Todoist is connected, count active tasks from the Todoist API result in
  // compute-focus. For the evidence count display we'll show "connected" if linked.
  return {
    notes: notesRes.count ?? 0,
    commits: commitsRes.count ?? 0,
    closedIssues: issuesRes.count ?? 0,
    todoistConnected,
    todoistTasks: todoistTasksRes.count ?? 0,
  };
}

// For full evidence fetch (used by generateRecap below)
async function gatherEvidence(
  period: RecapPeriod,
  session: { access_token: string }
) {
  const supabase = await createClient();
  const { start, end } = getPeriodDates(period);
  const startISO = start.toISOString();
  const endISO = end.toISOString();

  const [notesRes, commitsRes, issuesRes] = await Promise.all([
    supabase
      .from("notes")
      .select("content, created_at")
      .gte("created_at", startISO)
      .lte("created_at", endISO)
      .order("created_at", { ascending: true })
      .limit(50),

    supabase
      .from("commits")
      .select("message, committed_at")
      .gte("committed_at", startISO)
      .lte("committed_at", endISO)
      .order("committed_at", { ascending: true })
      .limit(100),

    supabase
      .from("funnel_issues")
      .select("title")
      .eq("state", "closed")
      .gte("updated_at", startISO)
      .lte("updated_at", endISO)
      .limit(50),
  ]);

  // Fetch active Todoist tasks (non-fatal)
  let todoistTasks: Array<{ content: string }> = [];
  try {
    const todoistRes = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/todoist-fetch-data`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type: "tasks" }),
      }
    );
    if (todoistRes.ok) {
      const d = await todoistRes.json();
      const tasks: Array<{ content: string }> = Array.isArray(d.tasks)
        ? d.tasks
        : (d.tasks_added_or_updated ?? []);
      todoistTasks = tasks.slice(0, 30).map((t) => ({ content: t.content }));
    }
  } catch {
    // non-fatal
  }

  return {
    notes: notesRes.data ?? [],
    commits: commitsRes.data ?? [],
    closedIssues: issuesRes.data ?? [],
    todoistTasks,
  };
}

// ── Generate recap ────────────────────────────────────────────────────────────

const FREE_LIMIT = 3;
const PAID_LIMIT = 50;

export async function generateRecap(
  period: RecapPeriod,
  format: RecapFormat
): Promise<RecapResult> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { text: "", format, error: "Not authenticated" };
  }

  // Usage gate
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "summaries_used_this_period, period_start, funnel_ltd_tier, subscription_status, subscription_current_period_end"
    )
    .eq("id", user.id)
    .single();

  if (!profile) {
    return { text: "", format, error: "Unable to load profile" };
  }

  const isPaid =
    profile.funnel_ltd_tier === "ship" ||
    profile.subscription_status === "active";
  const limit = isPaid ? PAID_LIMIT : FREE_LIMIT;

  // Reset counter if needed
  const now = new Date();
  const periodStart = profile.period_start
    ? new Date(profile.period_start)
    : now;
  const needsReset =
    now.getUTCMonth() !== periodStart.getUTCMonth() ||
    now.getUTCFullYear() !== periodStart.getUTCFullYear();

  let used = profile.summaries_used_this_period ?? 0;
  if (needsReset) {
    used = 0;
    await supabase
      .from("profiles")
      .update({ summaries_used_this_period: 0, period_start: now.toISOString() })
      .eq("id", user.id);
  }

  if (used >= limit) {
    return {
      text: "",
      format,
      error: `You've used ${used} of ${limit} recaps this month.${
        !isPaid ? " Upgrade to Ship to get 50/month." : ""
      }`,
    };
  }

  // Gather evidence
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return { text: "", format, error: "No active session" };
  }

  const { start, end, label } = getPeriodDates(period);
  const evidence = await gatherEvidence(period, sessionData.session);

  // Call generate-recap edge function
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/generate-recap`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sessionData.session.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        period_label: label,
        format,
        notes: evidence.notes,
        commits: evidence.commits,
        closed_issues: evidence.closedIssues,
        todoist_tasks: evidence.todoistTasks,
      }),
    }
  );

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    return {
      text: "",
      format,
      error: err.error ?? "Generation failed. Please try again.",
    };
  }

  const result = await response.json();
  if (!result.text) {
    return { text: "", format, error: "No text returned from AI" };
  }

  // Increment usage counter
  await supabase
    .from("profiles")
    .update({ summaries_used_this_period: used + 1 })
    .eq("id", user.id);

  return { text: result.text, format };
}

// ── Profile helpers for gate display ─────────────────────────────────────────

export async function getRecapProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select(
      "summaries_used_this_period, period_start, funnel_ltd_tier, subscription_status"
    )
    .eq("id", user.id)
    .single();
  return data;
}
