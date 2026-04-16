import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const OPENAI_MODEL = 'gpt-4o-mini';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ── Format presets ────────────────────────────────────────────────────────────

const SYSTEM_PROMPTS: Record<string, string> = {
  'client-update':
    `You write professional client updates. Be concise, confident, and outcome-focused. Use first person. Avoid technical jargon. Focus on what was delivered and the value it provides. Keep it to 2–3 short paragraphs. No bullet lists — write in prose. Always describe the time period accurately using the period label provided in the evidence header — do not substitute it with vague terms like "this past week".`,

  'standup':
    `You write brief standup updates. Always use exactly three bold section headers in this order: **Did**, **Doing**, **Blocked**. Under each header, write 1–3 concise bullet points. If nothing is blocked, write "Nothing" under Blocked. Be specific. Always describe the time period accurately using the period label provided in the evidence header.`,

  'release-notes':
    `You write technical release notes in changelog format. Group entries under bold headers such as **Added**, **Changed**, **Fixed**, or **Removed** — only use the headers that apply. Each entry is a bullet point starting with a past-tense verb. Write for a developer audience. Be specific. Always describe the time period accurately using the period label provided in the evidence header.`,

  'build-in-public':
    `You write honest, personal "building in public" posts suitable for Twitter/X or LinkedIn. Write in first person, narrative style. Share what was worked on, what you learned, and what's next. Keep it engaging and authentic — 150 to 250 words. Skip hashtags. Always describe the time period accurately using the period label provided in the evidence header — do not substitute it with vague terms like "this past week" unless the period actually is a single week.`,
};

// ── Prompt builder ────────────────────────────────────────────────────────────

function buildUserPrompt(data: {
  periodLabel: string;
  format: string;
  notes: Array<{ content: string; created_at: string }>;
  commits: Array<{ message: string; committed_at: string }>;
  closedIssues: Array<{ title: string }>;
  todoistTasks: Array<{ content: string }>;
}): string {
  const { periodLabel, notes, commits, closedIssues, todoistTasks } = data;
  const hasAny =
    notes.length > 0 ||
    commits.length > 0 ||
    closedIssues.length > 0 ||
    todoistTasks.length > 0;

  let prompt = `# Work Evidence — ${periodLabel}\n\n`;

  if (!hasAny) {
    prompt += `No recorded activity found for this period.\n\n`;
  }

  if (notes.length > 0) {
    prompt += `## Notes (${notes.length})\n`;
    notes.forEach((n) => {
      const date = new Date(n.created_at).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      prompt += `- [${date}] ${n.content.slice(0, 400)}\n`;
    });
    prompt += '\n';
  }

  if (commits.length > 0) {
    prompt += `## Git Commits (${commits.length})\n`;
    commits.forEach((c) => {
      // First line of the commit message only
      prompt += `- ${c.message.split('\n')[0].slice(0, 200)}\n`;
    });
    prompt += '\n';
  }

  if (closedIssues.length > 0) {
    prompt += `## Closed GitHub Issues (${closedIssues.length})\n`;
    closedIssues.forEach((i) => {
      prompt += `- ${i.title}\n`;
    });
    prompt += '\n';
  }

  if (todoistTasks.length > 0) {
    prompt += `## Todoist Tasks (${todoistTasks.length})\n`;
    todoistTasks.forEach((t) => {
      prompt += `- ${t.content}\n`;
    });
    prompt += '\n';
  }

  prompt += `---\n\nBased on the evidence above, write a ${data.format.replace(/-/g, ' ')}.`;
  return prompt;
}

// ── Main handler ──────────────────────────────────────────────────────────────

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
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      return new Response(JSON.stringify({ error: 'OpenAI API key not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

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

    const body = await req.json();
    const {
      period_label = 'this period',
      format,
      notes = [],
      commits = [],
      closed_issues = [],
      todoist_tasks = [],
    } = body;

    if (!format || !SYSTEM_PROMPTS[format]) {
      return new Response(JSON.stringify({ error: `Unknown format: ${format}` }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userPrompt = buildUserPrompt({
      periodLabel: period_label,
      format,
      notes,
      commits,
      closedIssues: closed_issues,
      todoistTasks: todoist_tasks,
    });

    const openaiRes = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPTS[format] },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.5,
        max_tokens: 800,
      }),
    });

    if (!openaiRes.ok) {
      const err = await openaiRes.json();
      console.error('OpenAI error:', err);
      return new Response(
        JSON.stringify({ error: 'AI generation failed', details: err.error?.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const aiData = await openaiRes.json();
    const text = aiData.choices[0]?.message?.content ?? '';

    return new Response(JSON.stringify({ text }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('generate-recap error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
