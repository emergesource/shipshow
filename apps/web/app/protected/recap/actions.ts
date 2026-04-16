"use server";

import { createClient } from "@/lib/supabase/server";
import { getPeriodDates, type RecapPeriod, type RecapFormat } from "./constants";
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

// ── GitHub live commit fetch ────────────────────────────────────────────────

async function getGitHubToken(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("oauth_connections")
    .select("access_token")
    .eq("user_id", userId)
    .eq("provider", "github")
    .single();
  return data?.access_token ?? null;
}

async function fetchRepoCommits(
  token: string,
  fullName: string,
  since: string,
  until: string
): Promise<Array<{ message: string; committed_at: string }>> {
  try {
    const url = `https://api.github.com/repos/${fullName}/commits?since=${encodeURIComponent(since)}&until=${encodeURIComponent(until)}&per_page=100`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data.map((c: { commit: { message: string; author?: { date: string }; committer?: { date: string } } }) => ({
      message: c.commit?.message ?? "",
      committed_at: c.commit?.author?.date ?? c.commit?.committer?.date ?? "",
    }));
  } catch {
    return [];
  }
}

async function fetchRepoClosedIssues(
  token: string,
  fullName: string,
  since: string,
  until: string
): Promise<Array<{ title: string; closed_at: string }>> {
  try {
    const url = `https://api.github.com/repos/${fullName}/issues?state=closed&since=${encodeURIComponent(since)}&per_page=100`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    // Filter client-side to closed_at within the period
    return data
      .filter((i: { pull_request?: unknown; closed_at?: string }) => {
        if (i.pull_request) return false; // skip PRs
        if (!i.closed_at) return false;
        return i.closed_at >= since && i.closed_at <= until;
      })
      .map((i: { title: string; closed_at: string }) => ({
        title: i.title ?? "",
        closed_at: i.closed_at ?? "",
      }));
  } catch {
    return [];
  }
}

async function getClosedIssuesFromGitHub(
  userId: string,
  startISO: string,
  endISO: string,
  projectId?: string
): Promise<Array<{ title: string; closed_at: string }>> {
  const token = await getGitHubToken(userId);
  if (!token) return [];

  const supabase = await createClient();
  const repos = await resolveFunnelRepos(supabase, userId, projectId);

  if (!repos || repos.length === 0) return [];

  const results = await Promise.all(
    repos
      .filter((r) => r.full_name)
      .map((r) => fetchRepoClosedIssues(token, r.full_name!, startISO, endISO))
  );
  return results.flat();
}

async function getCommitsFromGitHub(
  userId: string,
  startISO: string,
  endISO: string,
  projectId?: string
): Promise<Array<{ message: string; committed_at: string }>> {
  const token = await getGitHubToken(userId);
  if (!token) return [];

  const supabase = await createClient();
  const repos = await resolveFunnelRepos(supabase, userId, projectId);

  if (!repos || repos.length === 0) return [];

  const results = await Promise.all(
    repos
      .filter((r) => r.full_name)
      .map((r) => fetchRepoCommits(token, r.full_name!, startISO, endISO))
  );
  return results.flat();
}

// ── Repo resolution ──────────────────────────────────────────────────────────
// When a projectId is supplied, resolve funnel_repos via the existing
// project_repositories → repositories join (matched on github_repo_id).
// Falls back to all user funnel_repos when no project is selected.

async function resolveFunnelRepos(
  supabase: Awaited<ReturnType<typeof import("@/lib/supabase/server").createClient>>,
  userId: string,
  projectId?: string
): Promise<Array<{ full_name: string }>> {
  if (!projectId) {
    // All projects: combine funnel_repos + repos linked via project_repositories
    const [funnelRes, allProjRepos] = await Promise.all([
      supabase
        .from("funnel_repos")
        .select("full_name")
        .eq("user_id", userId)
        .limit(20),
      supabase
        .from("project_repositories")
        .select("projects!inner(user_id), repositories(full_name)")
        .eq("projects.user_id", userId)
        .limit(20),
    ]);

    const seen = new Set<string>();

    (funnelRes.data ?? [])
      .map((r) => r.full_name)
      .filter(Boolean)
      .forEach((n) => seen.add(n!));

    (allProjRepos.data ?? [])
      .flatMap((pr) => {
        const r = pr.repositories as Array<{ full_name: string | null }> | { full_name: string | null } | null;
        if (!r) return [];
        if (Array.isArray(r)) return r.map((x) => x.full_name);
        return [r.full_name];
      })
      .filter((n): n is string => !!n)
      .forEach((n) => seen.add(n));

    return Array.from(seen).slice(0, 20).map((full_name) => ({ full_name }));
  }

  // Get github_repo_ids linked to this project via project_repositories
  const { data: projRepos } = await supabase
    .from("project_repositories")
    .select("repositories(github_repo_id)")
    .eq("project_id", projectId)
    .limit(10);

  if (!projRepos || projRepos.length === 0) return [];

  const githubIds = projRepos
    .flatMap((pr) => {
      const r = pr.repositories as Array<{ github_repo_id: number | null }> | { github_repo_id: number | null } | null;
      if (!r) return [];
      if (Array.isArray(r)) return r.map((x) => x.github_repo_id);
      return [r.github_repo_id];
    })
    .filter((id): id is number => id !== null);

  if (githubIds.length === 0) return [];

  const { data: funnelRepos } = await supabase
    .from("funnel_repos")
    .select("full_name")
    .eq("user_id", userId)
    .in("github_repo_id", githubIds)
    .limit(10);

  return (funnelRepos ?? []).filter((r) => r.full_name);
}

// ── Projects ─────────────────────────────────────────────────────────────────

export async function getProjects(): Promise<Array<{ id: string; name: string }>> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id, name")
    .order("name");
  return data ?? [];
}

// ── Evidence gathering ────────────────────────────────────────────────────────

export async function getEvidenceCounts(
  period: RecapPeriod,
  projectId?: string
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

  const [notesRes, todoistRes, commits, closedIssues] = await Promise.all([
    // Notes written in period (RLS scopes to user's projects)
    (() => {
      let q = supabase
        .from("notes")
        .select("id", { count: "exact", head: true })
        .gte("created_at", startISO)
        .lte("created_at", endISO);
      if (projectId) q = q.eq("project_id", projectId);
      return q;
    })(),

    // Is Todoist connected?
    supabase
      .from("oauth_connections")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("provider", "todoist"),

    // Live GitHub commits from funnel_repos (scoped to project if selected)
    getCommitsFromGitHub(user.id, startISO, endISO, projectId),

    // Live closed issues from GitHub API (scoped to project if selected)
    getClosedIssuesFromGitHub(user.id, startISO, endISO, projectId),
  ]);

  const todoistConnected = (todoistRes.count ?? 0) > 0;

  return {
    notes: notesRes.count ?? 0,
    commits: commits.length,
    closedIssues: closedIssues.length,
    todoistConnected,
    todoistTasks: 0,
  };
}

// For full evidence fetch (used by generateRecap below)
async function gatherEvidence(
  period: RecapPeriod,
  userId: string,
  session: { access_token: string },
  projectId?: string
) {
  const supabase = await createClient();
  const { start, end } = getPeriodDates(period);
  const startISO = start.toISOString();
  const endISO = end.toISOString();

  const [notesRes, commits, closedIssues] = await Promise.all([
    (() => {
      let q = supabase
        .from("notes")
        .select("content, created_at")
        .gte("created_at", startISO)
        .lte("created_at", endISO)
        .order("created_at", { ascending: true })
        .limit(50);
      if (projectId) q = q.eq("project_id", projectId);
      return q;
    })(),

    getCommitsFromGitHub(userId, startISO, endISO, projectId),

    // Live closed issues from GitHub API (sync only stores open issues)
    getClosedIssuesFromGitHub(userId, startISO, endISO, projectId),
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
    commits,
    closedIssues,
    todoistTasks,
  };
}

// ── Generate recap ────────────────────────────────────────────────────────────

const FREE_LIMIT = 3;
const PAID_LIMIT = 50;

export async function generateRecap(
  period: RecapPeriod,
  format: RecapFormat,
  projectId?: string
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
  const evidence = await gatherEvidence(period, user.id, sessionData.session, projectId);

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
