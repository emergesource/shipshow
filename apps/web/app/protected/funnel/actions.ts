"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function enrichIssueWithAI(funnelIssueId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Not authenticated" };

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { error: "No active session" };

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/funnel-ai-enrich`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ funnel_issue_id: funnelIssueId }),
      }
    );

    const result = await response.json();

    if (!response.ok) return { error: result.error || "Enrichment failed" };

    revalidatePath("/protected/funnel");
    revalidatePath("/protected/funnel/focus");
    return { success: true, enrichment: result.enrichment };
  } catch (error) {
    console.error("Error enriching issue:", error);
    return { error: "Failed to enrich issue" };
  }
}
