import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getGitHubToken, fetchFromGitHub } from '../_shared/github.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function computeScore(issue: any) {
  const now = new Date();
  const updatedAt = issue.updated_at ? new Date(issue.updated_at) : new Date(issue.created_at);
  const createdAt = issue.created_at ? new Date(issue.created_at) : updatedAt;

  const daysSinceUpdate = Math.max(0, (now.getTime() - updatedAt.getTime()) / (1000 * 60 * 60 * 24));
  const daysSinceCreate = Math.max(0, (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));

  // Recency weight: more recent -> higher score
  let recency = Math.max(0, 7 - daysSinceUpdate); // 0-7

  // Comment activity
  const commentActivity = (issue.comments || 0) * 0.5;

  // Label weight
  const labels = (issue.labels || []).map((l: any) => (l && l.name ? l.name.toLowerCase() : ''));
  let labelWeight = 0;
  if (labels.includes('bug') || labels.includes('type:bug')) labelWeight += 3;
  if (labels.includes('feature') || labels.includes('enhancement') || labels.includes('type:feature')) labelWeight += 1;

  // Staleness penalty
  const staleness = daysSinceCreate * 0.1;

  const score = recency + commentActivity + labelWeight - staleness;
  return Math.round(score * 100) / 100;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { funnel_repo_id, since } = await req.json();
    if (!funnel_repo_id) {
      return new Response(JSON.stringify({ error: 'funnel_repo_id is required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid authentication token' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Verify funnel_repo belongs to user
    const { data: funnelRepo, error: funnelError } = await supabase
      .from('funnel_repos')
      .select('id, full_name, owner, name, github_repo_id')
      .eq('id', funnel_repo_id)
      .eq('user_id', user.id)
      .single();

    if (funnelError || !funnelRepo) {
      return new Response(JSON.stringify({ error: 'Funnel repo not found or access denied' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (!funnelRepo.full_name) {
      return new Response(JSON.stringify({ error: 'Repository full_name is required for GitHub API calls' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const githubToken = await getGitHubToken(supabase, user.id);

    // Fetch all issues (open + closed) so state changes are reflected in our DB
    let endpoint = `/repos/${funnelRepo.full_name}/issues?state=all&per_page=100`;
    if (since) endpoint += `&since=${since}`;

    const issues = await fetchFromGitHub(endpoint, githubToken);

    if (!Array.isArray(issues)) {
      return new Response(JSON.stringify({ error: 'Unexpected response from GitHub' }), { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const issueData = issues.map((i: any) => {
      const labels = i.labels || [];
      const labelNames = labels.map((l: any) => (l && l.name ? l.name.toLowerCase() : ''));
      const isBug = labelNames.includes('bug') || labelNames.includes('type:bug');
      const isFeature = labelNames.includes('feature') || labelNames.includes('enhancement') || labelNames.includes('type:feature');

      return {
        funnel_repo_id,
        github_issue_id: i.id,
        issue_number: i.number,
        title: i.title,
        body: i.body || '',
        labels: labels,             // pass raw array; Supabase client serialises jsonb correctly
        created_at_github: i.created_at,
        updated_at_github: i.updated_at,
        comments_count: i.comments || 0,
        is_bug: isBug,
        is_feature: isFeature,
        state: i.state || 'open',
        score: computeScore(i),
        updated_at: new Date().toISOString()
      };
    });

    if (issueData.length === 0) {
      // still update last_synced_at on funnel_repos
      await supabase
        .from('funnel_repos')
        .update({ last_synced_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', funnel_repo_id);

      return new Response(JSON.stringify({ success: true, count: 0, message: 'No issues found' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Upsert issues, on conflict (funnel_repo_id, github_issue_id)
    const { error: insertError } = await supabase
      .from('funnel_issues')
      .upsert(issueData, { onConflict: 'funnel_repo_id,github_issue_id' });

    if (insertError) {
      console.error('Error inserting funnel issues:', insertError);
      return new Response(JSON.stringify({ error: 'Failed to store issues' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Update funnel_repos last_synced_at
    await supabase
      .from('funnel_repos')
      .update({ last_synced_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', funnel_repo_id);

    return new Response(JSON.stringify({ success: true, count: issueData.length }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Error in github-fetch-issues:', error);
    return new Response(JSON.stringify({ error: error.message || 'Internal server error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
