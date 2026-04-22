import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// ============================================================================
// CORS Headers
// ============================================================================
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================================================
// Types
// ============================================================================
export interface FocusItem {
  source: 'todoist' | 'github';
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

// ============================================================================
// Scoring: Todoist
// Todoist API priority values: 4=p1(urgent), 3=p2, 2=p3, 1=p4(normal)
// ============================================================================
function scoreTodoistTask(task: any): number {
  const baseScores: Record<number, number> = { 4: 10, 3: 7, 2: 4, 1: 1 };
  let score = baseScores[task.priority] ?? 1;

  if (task.due?.date) {
    // Todoist due dates are YYYY-MM-DD (UTC midnight when parsed by Date)
    const nowUtc = new Date();
    const todayUtc = new Date(Date.UTC(
      nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate()
    ));
    const tomorrowUtc = new Date(todayUtc);
    tomorrowUtc.setUTCDate(todayUtc.getUTCDate() + 1);

    const dueDate = new Date(task.due.date); // parses as UTC midnight

    if (dueDate < todayUtc) score += 8;                              // overdue
    else if (dueDate.getTime() === todayUtc.getTime()) score += 5;  // due today
    else if (dueDate.getTime() === tomorrowUtc.getTime()) score += 3; // due tomorrow
  }

  return Math.min(score, 20);
}

function isTodoistOverdue(task: any): boolean {
  if (!task.due?.date) return false;
  const nowUtc = new Date();
  const todayUtc = new Date(Date.UTC(
    nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate()
  ));
  return new Date(task.due.date) < todayUtc;
}

// ============================================================================
// Main Handler
// ============================================================================
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    // ── Auth ────────────────────────────────────────────────────────────────
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid authentication' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const items: FocusItem[] = [];

    // ── Todoist ──────────────────────────────────────────────────────────────
    try {
      const { data: oauthRow } = await supabase
        .from('oauth_connections')
        .select('access_token')
        .eq('user_id', user.id)
        .eq('provider', 'todoist')
        .single();

      if (oauthRow?.access_token) {
        // Fetch projects and tasks in parallel
        const [tasksRes, projectsRes] = await Promise.all([
          fetch('https://api.todoist.com/api/v1/tasks', {
            headers: { 'Authorization': `Bearer ${oauthRow.access_token}` },
          }),
          fetch('https://api.todoist.com/api/v1/projects', {
            headers: { 'Authorization': `Bearer ${oauthRow.access_token}` },
          }),
        ]);

        // Build project id → name map (non-fatal if it fails)
        const projectNames: Record<string, string> = {};
        if (projectsRes.ok) {
          const projData = await projectsRes.json();
          const projects: any[] = Array.isArray(projData) ? projData : (projData.results ?? []);
          for (const p of projects) {
            projectNames[String(p.id)] = p.name;
          }
        }

        if (tasksRes.ok) {
          const data = await tasksRes.json();
          // API v1 may return array directly or { results: [...] }
          const tasks: any[] = Array.isArray(data) ? data : (data.results ?? []);

          for (const task of tasks) {
            items.push({
              source: 'todoist',
              source_id: String(task.id),
              title: task.content,
              score: scoreTodoistTask(task),
              due_date: task.due?.date ?? null,
              is_overdue: isTodoistOverdue(task),
              labels: Array.isArray(task.labels) ? task.labels : [],
              url: `https://todoist.com/app/task/${task.id}`,
              context_name: task.project_id ? (projectNames[String(task.project_id)] ?? null) : null,
            });
          }
        } else {
          console.error('Todoist API error:', tasksRes.status, await tasksRes.text());
        }
      }
    } catch (err) {
      // Non-fatal: GitHub items still shown
      console.error('Todoist fetch error:', err);
    }

    // ── GitHub funnel issues ─────────────────────────────────────────────────
    try {
      const { data: issues, error: issueError } = await supabase
        .from('funnel_issues')
        .select(`
          id,
          github_issue_id,
          issue_number,
          title,
          score,
          labels,
          funnel_repos!inner ( owner, name ),
          funnel_issue_ai ( priority, impact_type, reasoning, suggested_next_step )
        `)
        .eq('state', 'open')
        .order('score', { ascending: false })
        .limit(50);

      if (issueError) {
        console.error('GitHub issues query error:', issueError);
      }

      for (const issue of (issues ?? [])) {
        const repo = issue.funnel_repos as { owner: string; name: string };

        const aiRow = Array.isArray(issue.funnel_issue_ai)
          ? issue.funnel_issue_ai[0]
          : issue.funnel_issue_ai as any;
        const aiBonus = aiRow?.priority ? (aiRow.priority as number) * 2 : 0;
        const finalScore = Math.min((issue.score ?? 0) + aiBonus, 20);

        const labels: string[] = Array.isArray(issue.labels)
          ? issue.labels.map((l: any) => (typeof l === 'string' ? l : l?.name)).filter(Boolean)
          : [];

        items.push({
          source: 'github',
          source_id: String(issue.github_issue_id),
          title: issue.title ?? '(no title)',
          score: finalScore,
          due_date: null,
          is_overdue: false,
          labels,
          url: issue.issue_number
            ? `https://github.com/${repo.owner}/${repo.name}/issues/${issue.issue_number}`
            : `https://github.com/${repo.owner}/${repo.name}/issues`,
          context_name: `${repo.owner}/${repo.name}`,
          ai_priority: aiRow?.priority ?? null,
          ai_reasoning: aiRow?.reasoning ?? null,
          ai_impact_type: aiRow?.impact_type ?? null,
          ai_next_step: aiRow?.suggested_next_step ?? null,
          funnel_issue_id: issue.id,
        });
      }
    } catch (err) {
      console.error('GitHub issues fetch error:', err);
    }

    // ── Sort + cap + return ──────────────────────────────────────────────────
    items.sort((a, b) => b.score - a.score);

    return new Response(JSON.stringify({ items: items.slice(0, 20) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    console.error('compute-focus error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
