-- Migration: fix funnel RLS policies and add ai enrichments counter

-- ============================================================================
-- FUNNEL RLS POLICIES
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

-- ============================================================================
-- AI ENRICHMENTS COUNTER
-- ============================================================================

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
