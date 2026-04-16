-- Add optional project association to funnel_repos
-- Allows scoping GitHub commits/issues to a project in Recap

ALTER TABLE funnel_repos
  ADD COLUMN IF NOT EXISTS project_id uuid
    REFERENCES projects(id) ON DELETE SET NULL;
