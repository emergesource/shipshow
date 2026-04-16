-- Add issue_number to funnel_issues for correct GitHub URL construction
-- github_issue_id stores the internal node ID; issue_number is what appears in URLs

ALTER TABLE funnel_issues
  ADD COLUMN IF NOT EXISTS issue_number integer;
