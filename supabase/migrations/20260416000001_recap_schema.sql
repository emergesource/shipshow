-- Phase 2: Recap screen schema changes
-- Add format column and make project_id / audience_id nullable on summaries

ALTER TABLE summaries
  ADD COLUMN IF NOT EXISTS format text;

-- Drop existing NOT NULL constraints so recaps can be saved without a project or audience
ALTER TABLE summaries
  ALTER COLUMN project_id DROP NOT NULL;

ALTER TABLE summaries
  ALTER COLUMN audience_id DROP NOT NULL;
