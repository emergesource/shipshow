"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  owner: { login: string };
  html_url?: string;
  description?: string | null;
  default_branch?: string;
  updated_at?: string;
}

export async function addFunnelRepo(repo: GitHubRepo) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Not authenticated" };

  // Check if already exists for this user
  const { data: existing } = await supabase
    .from("funnel_repos")
    .select("id")
    .eq("user_id", user.id)
    .eq("github_repo_id", repo.id)
    .single();

  let funnelRepoId: string;

  if (existing) {
    funnelRepoId = existing.id;
  } else {
    const { data: newRepo, error: insertError } = await supabase
      .from("funnel_repos")
      .insert({
        user_id: user.id,
        github_repo_id: repo.id,
        owner: repo.owner.login,
        name: repo.name,
        full_name: repo.full_name,
      })
      .select("id")
      .single();

    if (insertError || !newRepo) {
      console.error("Error inserting funnel repo:", insertError);
      return { error: "Failed to add repository" };
    }

    funnelRepoId = newRepo.id;
  }

  // Trigger initial sync
  const syncResult = await syncFunnelRepo(funnelRepoId);
  if (syncResult.error) {
    // Repo was added but sync failed — not fatal
    console.warn("Initial sync failed:", syncResult.error);
  }

  revalidatePath("/protected/funnel");
  revalidatePath("/protected/funnel/repos");
  return { success: true, id: funnelRepoId, syncCount: syncResult.count };
}

export async function removeFunnelRepo(funnelRepoId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Not authenticated" };

  const { error: deleteError } = await supabase
    .from("funnel_repos")
    .delete()
    .eq("id", funnelRepoId)
    .eq("user_id", user.id);

  if (deleteError) {
    console.error("Error removing funnel repo:", deleteError);
    return { error: "Failed to remove repository" };
  }

  revalidatePath("/protected/funnel");
  revalidatePath("/protected/funnel/repos");
  return { success: true };
}

export async function syncAllFunnelRepos() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Not authenticated" };

  const { data: repos } = await supabase
    .from("funnel_repos")
    .select("id")
    .eq("user_id", user.id);

  if (!repos || repos.length === 0) return { success: true, total: 0 };

  const results = await Promise.all(repos.map((r) => syncFunnelRepo(r.id)));
  const failed = results.filter((r) => r.error).length;

  revalidatePath("/protected/funnel/repos");
  return { success: true, total: repos.length, failed };
}

export async function assignRepoToProject(funnelRepoId: string, projectId: string | null) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("funnel_repos")
    .update({ project_id: projectId })
    .eq("id", funnelRepoId)
    .eq("user_id", user.id);

  if (error) return { error: "Failed to update project assignment" };

  revalidatePath("/protected/funnel/repos");
  return { success: true };
}

export async function syncFunnelRepo(funnelRepoId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Not authenticated" };

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { error: "No active session" };

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/github-fetch-issues`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ funnel_repo_id: funnelRepoId }),
      }
    );

    const result = await response.json();

    if (!response.ok) return { error: result.error || "Sync failed" };

    revalidatePath("/protected/funnel");
    revalidatePath("/protected/funnel/repos");
    return { success: true, count: result.count as number };
  } catch (error) {
    console.error("Error syncing funnel repo:", error);
    return { error: "Failed to sync issues" };
  }
}

export async function fetchGitHubReposForFunnel() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Not authenticated", repos: [] as GitHubRepo[] };

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { error: "No active session", repos: [] as GitHubRepo[] };

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/github-fetch-repos`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
      }
    );

    const result = await response.json();
    if (!response.ok) return { error: result.error || "Failed to fetch repos", repos: [] as GitHubRepo[] };

    return { repos: (result.repos || []) as GitHubRepo[] };
  } catch (error) {
    console.error("Error fetching GitHub repos for funnel:", error);
    return { error: "Failed to fetch repositories from GitHub", repos: [] as GitHubRepo[] };
  }
}
