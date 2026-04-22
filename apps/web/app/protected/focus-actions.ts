"use server";

import { createClient } from "@/lib/supabase/server";

export interface FocusItem {
  source: "todoist" | "github";
  source_id: string;
  title: string;
  score: number;
  due_date: string | null;
  is_overdue: boolean;
  labels: string[];
  url: string;
  /** Todoist project name or GitHub owner/repo */
  context_name: string | null;
  // Optional AI enrichment (GitHub issues only)
  ai_priority?: number | null;
  ai_reasoning?: string | null;
  ai_impact_type?: string | null;
  ai_next_step?: string | null;
  /** funnel_issues.id — present for GitHub source items only */
  funnel_issue_id?: string | null;
}

export async function getFocusItems(): Promise<FocusItem[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) return [];

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/compute-focus`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) return [];

    const json = await response.json();
    return Array.isArray(json.items) ? json.items : [];
  } catch {
    return [];
  }
}

export async function syncFunnelRepos(): Promise<void> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) return;

    const { data: repos } = await supabase
      .from("funnel_repos")
      .select("id");

    if (!repos?.length) return;

    await Promise.all(
      repos.map((repo) =>
        fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/github-fetch-issues`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${data.session!.access_token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ funnel_repo_id: repo.id }),
          }
        ).catch(() => null)
      )
    );
  } catch {
    // Non-fatal — refresh will still show existing data
  }
}
