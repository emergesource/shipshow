-- Migration: add ai_enrichments_used_this_period to profiles
-- (constraint and function are handled in 20260415000100)

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS ai_enrichments_used_this_period integer DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'funnel_issue_ai_funnel_issue_id_key'
  ) THEN
    ALTER TABLE funnel_issue_ai
      ADD CONSTRAINT funnel_issue_ai_funnel_issue_id_key UNIQUE (funnel_issue_id);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION increment_ai_enrichments(user_id_input uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  UPDATE profiles
  SET ai_enrichments_used_this_period = ai_enrichments_used_this_period + 1
  WHERE id = user_id_input;
$$;
