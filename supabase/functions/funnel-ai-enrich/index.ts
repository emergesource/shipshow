import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const OPENAI_MODEL = 'gpt-4o-mini';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `You are a senior engineering manager reviewing a list of open GitHub issues.
Your job is to analyse a single issue and return a structured assessment.
Return ONLY valid JSON — no markdown, no explanation outside the JSON object.`;

function buildUserPrompt(issue: {
  title: string;
  body: string;
  labels: string[];
  comments_count: number;
  is_bug: boolean;
  is_feature: boolean;
  created_at_github: string | null;
  updated_at_github: string | null;
}): string {
  const age = issue.created_at_github
    ? Math.floor((Date.now() - new Date(issue.created_at_github).getTime()) / (1000 * 60 * 60 * 24))
    : null;

  return `Analyse this GitHub issue and respond with a JSON object only.

Title: ${issue.title}
Labels: ${issue.labels.join(', ') || 'none'}
Type: ${issue.is_bug ? 'Bug' : issue.is_feature ? 'Feature request' : 'Other'}
Comments: ${issue.comments_count}
${age !== null ? `Age: ${age} days old` : ''}
${issue.body ? `\nDescription:\n${issue.body.slice(0, 1500)}` : ''}

Return exactly this JSON structure:
{
  "priority": <integer 1-5, where 5 is most urgent>,
  "impact_type": <one of: "user-facing", "revenue", "tech-debt", "security", "developer-experience">,
  "reasoning": "<1-2 sentence explanation of the priority rating>",
  "suggested_next_step": "<one concrete action the team should take next>"
}`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      return new Response(JSON.stringify({ error: 'OpenAI API key not configured' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid authentication token' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { funnel_issue_id } = await req.json();
    if (!funnel_issue_id) {
      return new Response(JSON.stringify({ error: 'funnel_issue_id is required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Verify user owns this issue via the repo relationship
    const { data: issue, error: issueError } = await supabase
      .from('funnel_issues')
      .select(`
        id, title, body, labels, comments_count, is_bug, is_feature,
        created_at_github, updated_at_github,
        funnel_repos!inner ( user_id )
      `)
      .eq('id', funnel_issue_id)
      .single();

    if (issueError || !issue) {
      return new Response(JSON.stringify({ error: 'Issue not found' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const repo = Array.isArray(issue.funnel_repos) ? issue.funnel_repos[0] : issue.funnel_repos;
    if (repo?.user_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Access denied' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Build labels as flat string array
    const labels: string[] = Array.isArray(issue.labels)
      ? issue.labels.map((l: any) => (l && l.name ? l.name : String(l))).filter(Boolean)
      : [];

    const userPrompt = buildUserPrompt({
      title: issue.title ?? '',
      body: issue.body ?? '',
      labels,
      comments_count: issue.comments_count ?? 0,
      is_bug: issue.is_bug ?? false,
      is_feature: issue.is_feature ?? false,
      created_at_github: issue.created_at_github,
      updated_at_github: issue.updated_at_github,
    });

    // Call OpenAI
    const openaiResponse = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 400,
        response_format: { type: 'json_object' },
      }),
    });

    if (!openaiResponse.ok) {
      const errorData = await openaiResponse.json();
      console.error('OpenAI error:', errorData);
      return new Response(JSON.stringify({ error: 'AI enrichment failed', details: errorData.error?.message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const openaiData = await openaiResponse.json();
    const raw = openaiData.choices[0]?.message?.content ?? '{}';

    let parsed: { priority?: number; impact_type?: string; reasoning?: string; suggested_next_step?: string };
    try {
      parsed = JSON.parse(raw);
    } catch {
      console.error('Failed to parse OpenAI JSON:', raw);
      return new Response(JSON.stringify({ error: 'Failed to parse AI response' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const now = new Date().toISOString();

    // Upsert into funnel_issue_ai
    const { error: upsertError } = await supabase
      .from('funnel_issue_ai')
      .upsert(
        {
          funnel_issue_id,
          priority: parsed.priority ?? null,
          impact_type: parsed.impact_type ?? null,
          reasoning: parsed.reasoning ?? null,
          suggested_next_step: parsed.suggested_next_step ?? null,
          generated_at: now,
          updated_at: now,
        },
        { onConflict: 'funnel_issue_id' }
      );

    if (upsertError) {
      console.error('Error storing AI enrichment:', upsertError);
      return new Response(JSON.stringify({ error: 'Failed to store enrichment' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Increment ai_enrichments_used_this_period on the profile
    await supabase.rpc('increment_ai_enrichments', { user_id_input: user.id });

    return new Response(
      JSON.stringify({ success: true, enrichment: parsed }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in funnel-ai-enrich:', error);
    return new Response(JSON.stringify({ error: error.message || 'Internal server error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
