-- Migration: add funnel tables for Issue Funnel feature

-- Add column to profiles for funnel LTD tier
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS funnel_ltd_tier text DEFAULT 'none';

-- Create funnel_repos
CREATE TABLE IF NOT EXISTS funnel_repos (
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

CREATE INDEX IF NOT EXISTS idx_funnel_repos_github_id ON funnel_repos(github_repo_id);

-- Create funnel_issues
CREATE TABLE IF NOT EXISTS funnel_issues (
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

CREATE INDEX IF NOT EXISTS idx_funnel_issues_github_id ON funnel_issues(github_issue_id);
CREATE INDEX IF NOT EXISTS idx_funnel_issues_score ON funnel_issues(score DESC);

-- Create funnel_issue_ai
CREATE TABLE IF NOT EXISTS funnel_issue_ai (
  id uuid primary key default gen_random_uuid(),
  funnel_issue_id uuid not null references funnel_issues(id) on delete cascade,
  priority integer,
  impact_type text,
  reasoning text,
  suggested_next_step text,
  generated_at timestamptz default now(),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

CREATE INDEX IF NOT EXISTS idx_funnel_issue_ai_funnel_issue_id ON funnel_issue_ai(funnel_issue_id);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE funnel_repos ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE funnel_repos TO authenticated;
DROP POLICY IF EXISTS "Users can manage their own funnel repos" ON funnel_repos;
CREATE POLICY "Users can manage their own funnel repos" ON funnel_repos
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

ALTER TABLE funnel_issues ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE funnel_issues TO authenticated;
DROP POLICY IF EXISTS "Users can manage funnel issues for their repos" ON funnel_issues;
CREATE POLICY "Users can manage funnel issues for their repos" ON funnel_issues
    FOR ALL
    USING (funnel_repo_id IN (SELECT id FROM funnel_repos WHERE user_id = auth.uid()))
    WITH CHECK (funnel_repo_id IN (SELECT id FROM funnel_repos WHERE user_id = auth.uid()));

ALTER TABLE funnel_issue_ai ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE funnel_issue_ai TO authenticated;
DROP POLICY IF EXISTS "Users can manage AI enrichments for their issues" ON funnel_issue_ai;
CREATE POLICY "Users can manage AI enrichments for their issues" ON funnel_issue_ai
    FOR ALL
    USING (funnel_issue_id IN (
        SELECT fi.id FROM funnel_issues fi
        JOIN funnel_repos fr ON fi.funnel_repo_id = fr.id
        WHERE fr.user_id = auth.uid()
    ))
    WITH CHECK (funnel_issue_id IN (
        SELECT fi.id FROM funnel_issues fi
        JOIN funnel_repos fr ON fi.funnel_repo_id = fr.id
        WHERE fr.user_id = auth.uid()
    ));
