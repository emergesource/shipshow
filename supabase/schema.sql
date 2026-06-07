-- ============================================================================
-- PROFILES
-- User profile information
-- ============================================================================
create table profiles (
  id uuid primary key references auth.users(id),
  name text,
  stripe_customer_id text,
  subscription_status text default 'free',
  subscription_plan text default 'free',
  subscription_current_period_end timestamptz,
  summaries_used_this_period integer default 0,
  ai_enrichments_used_this_period integer default 0,
  period_start timestamptz default now(),
  funnel_ltd_tier text default 'none',
  created_at timestamptz default now()
);

-- Index for fast customer lookups
create index idx_profiles_stripe_customer_id on profiles(stripe_customer_id);


alter table profiles enable row level security;
grant select, insert, update on table profiles to authenticated;
create policy "Users can manage their own profile" on profiles
  for all
  using ( auth.uid() = id )
  with check ( auth.uid() = id );

-- ============================================================================
-- SUBSCRIPTION_EVENTS
-- Audit trail for subscription lifecycle events
-- ============================================================================
create table subscription_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  stripe_event_id text unique,
  event_data jsonb,
  created_at timestamptz default now()
);

alter table subscription_events enable row level security;
grant select on table subscription_events to authenticated;
create policy "Users can view own subscription events" on subscription_events
  for select
  using ( auth.uid() = user_id );

-- Indexes for event lookups
create index idx_subscription_events_user_id on subscription_events(user_id, created_at desc);
create index idx_subscription_events_stripe_id on subscription_events(stripe_event_id);

-- ============================================================================
-- PROJECTS
-- Main container for work
-- ============================================================================
create table projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  name text not null,
  description text,
  todoist_project_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);


alter table projects enable row level security;
grant select, insert, update, delete on table projects to authenticated;
create policy "Users can manage their own projects" on projects
  for all
  using ( auth.uid() = user_id )
  with check ( auth.uid() = user_id );  

-- ============================================================================
-- NOTES
-- Raw written input from users
-- ============================================================================
create table notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id),
  title text,
  content text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);


alter table notes enable row level security;
grant select, insert, update, delete on table notes to authenticated;
create policy "Users can manage notes in their own projects" on notes
    for all
    using ( project_id in (select id from projects where user_id = auth.uid()) )
    with check ( project_id in (select id from projects where user_id = auth.uid()) );
    

-- ============================================================================
-- REPOSITORIES
-- Linked git repositories
-- ============================================================================
create table repositories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  provider text not null,
  repo_url text,
  default_branch text,
  github_repo_id bigint unique,
  owner text,
  name text,
  full_name text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);


alter table repositories enable row level security;
grant select, insert, update, delete on table repositories to authenticated;
create policy "Users can manage their own repositories" on repositories
    for all
    using ( auth.uid() = user_id )
    with check ( auth.uid() = user_id );


-- ============================================================================
-- FUNNEL_REPOS
-- Repositories watched by the Issue Funnel feature
-- ============================================================================
create table funnel_repos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  github_repo_id bigint,
  owner text,
  name text,
  full_name text,
  last_synced_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);


alter table funnel_repos enable row level security;
grant select, insert, update, delete on table funnel_repos to authenticated;
create policy "Users can manage their own funnel repos" on funnel_repos
    for all
    using ( auth.uid() = user_id )
    with check ( auth.uid() = user_id );

-- Index for fast lookups by github id
create index idx_funnel_repos_github_id on funnel_repos(github_repo_id);


-- ============================================================================
-- FUNNEL_ISSUES
-- Normalized GitHub issues for the funnel
-- ============================================================================
create table funnel_issues (
  id uuid primary key default gen_random_uuid(),
  funnel_repo_id uuid not null references funnel_repos(id) on delete cascade,
  github_issue_id bigint not null,
  title text,
  body text,
  labels jsonb default '[]'::jsonb,
  created_at_github timestamptz,
  updated_at_github timestamptz,
  comments_count integer default 0,
  is_bug boolean default false,
  is_feature boolean default false,
  state text,
  score double precision default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (funnel_repo_id, github_issue_id)
);

alter table funnel_issues enable row level security;
grant select, insert, update, delete on table funnel_issues to authenticated;
create policy "Users can view funnel issues for their repos" on funnel_issues
    for select
    using ( funnel_repo_id in (select id from funnel_repos where user_id = auth.uid()) );
create policy "Users can manage funnel issues for their repos" on funnel_issues
    for all
    using ( funnel_repo_id in (select id from funnel_repos where user_id = auth.uid()) )
    with check ( funnel_repo_id in (select id from funnel_repos where user_id = auth.uid()) );

create index idx_funnel_issues_github_id on funnel_issues(github_issue_id);
create index idx_funnel_issues_score on funnel_issues(score desc);


-- ============================================================================
-- FUNNEL_ISSUE_AI
-- AI enrichments for funnel issues
-- ============================================================================
create table funnel_issue_ai (
  id uuid primary key default gen_random_uuid(),
  funnel_issue_id uuid not null unique references funnel_issues(id) on delete cascade,
  priority integer,
  impact_type text,
  reasoning text,
  suggested_next_step text,
  generated_at timestamptz default now(),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table funnel_issue_ai enable row level security;
grant select, insert, update, delete on table funnel_issue_ai to authenticated;
create policy "Users can view AI enrichments for their issues" on funnel_issue_ai
    for select
    using ( funnel_issue_id in (select fi.id from funnel_issues fi join funnel_repos fr on fi.funnel_repo_id = fr.id where fr.user_id = auth.uid()) );
create policy "Users can manage AI enrichments for their issues" on funnel_issue_ai
    for all
    using ( funnel_issue_id in (select fi.id from funnel_issues fi join funnel_repos fr on fi.funnel_repo_id = fr.id where fr.user_id = auth.uid()) )
    with check ( funnel_issue_id in (select fi.id from funnel_issues fi join funnel_repos fr on fi.funnel_repo_id = fr.id where fr.user_id = auth.uid()) );

create index idx_funnel_issue_ai_funnel_issue_id on funnel_issue_ai(funnel_issue_id);



-- ============================================================================
-- PROJECT_REPOSITORIES
-- Join table for many-to-many relationship between projects and repositories
-- ============================================================================
create table project_repositories (
  project_id uuid not null references projects(id) on delete cascade,
  repository_id uuid not null references repositories(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (project_id, repository_id)
);


alter table project_repositories enable row level security;
grant select, insert, delete on table project_repositories to authenticated;
create policy "Users can manage project repositories in their own projects" on project_repositories
    for all
    using ( project_id in (select id from projects where user_id = auth.uid()) )
    with check ( project_id in (select id from projects where user_id = auth.uid()) );


-- ============================================================================
-- OAUTH_CONNECTIONS
-- Secure storage for OAuth tokens
-- ============================================================================
create table oauth_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  provider_user_id text,
  access_token text not null,
  refresh_token text,
  expires_at timestamptz,
  scope text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, provider)
);


alter table oauth_connections enable row level security;
grant select, insert, update, delete on table oauth_connections to authenticated;
create policy "Users can manage their own OAuth connections" on oauth_connections
    for all
    using ( auth.uid() = user_id )
    with check ( auth.uid() = user_id );


-- ============================================================================
-- COMMITS
-- Units of work that happened
-- ============================================================================
create table commits (
  id uuid primary key default gen_random_uuid(),
  repository_id uuid not null references repositories(id),
  sha text not null unique,
  author text,
  message text,
  committed_at timestamptz not null,
  created_at timestamptz default now()
);


alter table commits enable row level security;
grant select, insert, update, delete on table commits to authenticated;
create policy "Users can manage commits in their repositories" on commits
    for all
    using ( repository_id in (select id from repositories where user_id = auth.uid()) )
    with check ( repository_id in (select id from repositories where user_id = auth.uid()) );


-- ============================================================================
-- AUDIENCES
-- Target audiences for updates (global to user, reusable across projects)
-- ============================================================================
create table audiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  is_system_template boolean default false,
  system_template_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);


alter table audiences enable row level security;
grant select, insert, update, delete on table audiences to authenticated;
create policy "Users can manage their own audiences" on audiences
    for all
    using ( auth.uid() = user_id )
    with check ( auth.uid() = user_id );


-- ============================================================================
-- PROMPT_TEMPLATES
-- System-wide base prompts for AI summary generation
-- ============================================================================
create table prompt_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  system_prompt text not null,
  is_default boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table prompt_templates enable row level security;
grant select on table prompt_templates to authenticated;

-- ============================================================================
-- SUMMARIES
-- What the work means for a specific audience
-- ============================================================================
create table summaries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  audience_id uuid not null references audiences(id) on delete cascade,
  text text not null,
  period_start timestamptz,
  period_end timestamptz,
  repository_branches jsonb default '{}'::jsonb,
  todoist_tasks_active_count integer default 0,
  todoist_tasks_completed_count integer default 0,
  share_token uuid not null default gen_random_uuid(),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);


-- Unique index on share_token for public link lookups
create unique index idx_summaries_share_token on summaries(share_token);

alter table summaries enable row level security;
grant select, insert, update, delete on table summaries to authenticated;
create policy "Users can manage summaries in their own projects" on summaries
    for all
    using ( project_id in (select id from projects where user_id = auth.uid()) )
    with check ( project_id in (select id from projects where user_id = auth.uid()) );

-- ============================================================================
-- SUMMARY_NOTES
-- Join table linking summaries to notes
-- ============================================================================
create table summary_notes (
  summary_id uuid references summaries(id) on delete cascade,
  note_id uuid references notes(id) on delete cascade,
  primary key (summary_id, note_id)
);


alter table summary_notes enable row level security;
grant select, insert, delete on table summary_notes to authenticated;
create policy "Users can manage summary_notes in their own projects" on summary_notes
    for all
    using ( summary_id in (select s.id from summaries s join projects p on s.project_id = p.id where p.user_id = auth.uid()) )
    with check ( summary_id in  (select s.id from summaries s join projects p on s.project_id = p.id where p.user_id = auth.uid()) );

-- ============================================================================
-- SUMMARY_COMMITS
-- Join table linking summaries to commits
-- ============================================================================
create table summary_commits (
  summary_id uuid references summaries(id) on delete cascade,
  commit_id uuid references commits(id) on delete cascade,
  primary key (summary_id, commit_id)
);


alter table summary_commits enable row level security;
grant select, insert, delete on table summary_commits to authenticated;
create policy "Users can manage summary_commits in their own projects" on summary_commits
    for all
    using ( summary_id in (select s.id from summaries s join projects p on s.project_id = p.id where p.user_id = auth.uid()) )
    with check ( summary_id in  (select s.id from summaries s join projects p on s.project_id = p.id where p.user_id = auth.uid()) );

-- ============================================================================
-- CHANNELS
-- Where updates will be shared (Email, Twitter, LinkedIn, etc.)
-- ============================================================================
create table channels (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  prompt_template text not null,
  character_limit int,
  created_at timestamptz default now()
);


alter table channels enable row level security;
grant select on table channels to authenticated;
create policy "All users can read channels" on channels
  for select
  to authenticated
  using (true);

-- ============================================================================
-- MESSAGES
-- Channel-formatted versions of summaries
-- ============================================================================
create table messages (
  id uuid primary key default gen_random_uuid(),
  summary_id uuid not null references summaries(id) on delete cascade,
  channel_id uuid not null references channels(id) on delete cascade,
  text text not null,
  sent_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(summary_id, channel_id)
);


alter table messages enable row level security;
grant select, insert, update, delete on table messages to authenticated;
create policy "Users can manage messages in their own projects" on messages
    for all
    using ( summary_id in (select s.id from summaries s join projects p on s.project_id = p.id where p.user_id = auth.uid()) )
    with check ( summary_id in  (select s.id from summaries s join projects p on s.project_id = p.id where p.user_id = auth.uid()) );       
-- ============================================================================
-- RPC: PUBLIC SHARE ACCESS
-- Fetches shared summary data by token — SECURITY DEFINER bypasses RLS.
-- The share_token UUID is the credential; possession of it grants read access.
-- ============================================================================
create or replace function get_shared_summary(p_share_token uuid)
returns json
language plpgsql
security definer
as $$
declare
  result json;
begin
  select json_build_object(
    'id', s.id,
    'text', s.text,
    'period_start', s.period_start,
    'period_end', s.period_end,
    'created_at', s.created_at,
    'project_name', p.name,
    'audience_name', a.name,
    'messages', coalesce(
      (
        select json_agg(json_build_object(
          'id', m.id,
          'text', m.text,
          'channel_name', c.name,
          'character_limit', c.character_limit
        ) order by c.name)
        from messages m
        join channels c on m.channel_id = c.id
        where m.summary_id = s.id
      ),
      '[]'::json
    )
  )
  into result
  from summaries s
  join projects p on s.project_id = p.id
  join audiences a on s.audience_id = a.id
  where s.share_token = p_share_token;

  return result;
end;
$$;

grant execute on function get_shared_summary(uuid) to anon, authenticated;

-- ============================================================================
-- TRIGGER: AUTO-CREATE CLIENT AUDIENCE ON SIGNUP
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, name, subscription_status, subscription_plan, summaries_used_this_period, period_start)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.email),
    'free',
    'free',
    0,
    now()
  );

  insert into public.audiences (user_id, name, description, is_system_template, system_template_id)
  values (
    new.id,
    'Client',
    'External stakeholder interested in project progress, deliverables, and outcomes',
    true,
    'client'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
