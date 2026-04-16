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
