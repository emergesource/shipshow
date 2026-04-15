# Plan: Issue Funnel MVP — Add to Shipshow

## TL;DR
Add Issue Funnel as a `/funnel` section inside the existing Shipshow app. Reuse GitHub OAuth, Stripe, and edge function patterns already in place. Launch with a Lifetime Deal (LTD) for fastest revenue validation, then transition to subscription.

---

## Monetization Recommendations

**Recommendation: "LTD Bridge" strategy** — LTD for 60-90 days, then subscription for new users.

**Lifetime Deal Breakeven Math**
- Starter LTD: $49 — sell 20 → $980 (enough to know pricing is right)
- Pro LTD: $99 — sell 20 → $2,000 (meaningful validation)
- Combined 50 LTDs → $3,500-$5,000. If you *can't* sell 30 LTDs in 90 days, the audience/messaging needs work — that's the signal.
- Cap at 150 LTD buyers total to protect long-term unit economics.

**Tiers (LTD Phase):**

| | Free | Starter LTD — $49 | Pro LTD — $99 |
|---|---|---|---|
| Repos | 1 | 5 | Unlimited |
| AI enrichments/month | 0 | 30 | Unlimited |
| Focus mode | No | Yes | Yes |
| Issue sync | Manual only | Auto | Auto |

**After LTD phase → Subscription pricing:**

| | Free | Solo — $9/mo | Pro — $19/mo |
|---|---|---|---|
| Repos | 1 | 10 | Unlimited |
| AI enrichments/month | 0 | 30 | Unlimited |
| Focus mode | No | Yes | Yes |

**Why $9 not $12?** Lower anchor increases trial-to-paid conversion. Competitors (Linear, Plane) are $8-18/mo per seat. $9 solo is frictionless; feel free to A/B test $12.

**LTD Distribution channels in priority order:**
1. Your own mailing list / Twitter/X announcement
2. Product Hunt launch (schedule for Tuesday-Thursday morning PST)
3. Indie Hackers / Reddit r/SideProject
4. AppSumo (only after you have reviews — cuts 30-70% margin)

---

## Phase 1 — Foundation (DB + GitHub Issues Sync)

*Goal: Issues are in the database. Nothing visible yet.*

1. Update `supabase/schema.sql` — add 3 new tables and profiles column:
   - `funnel_repos` (user_id, github_repo_id, owner, name, full_name, last_synced_at, RLS)
   - `funnel_issues` (funnel_repo_id, github_issue_id, title, body, labels jsonb, comments_count, is_bug, is_feature, state, score float, RLS)
   - `funnel_issue_ai` (funnel_issue_id, priority int, impact_type text, reasoning text, suggested_next_step text, generated_at, RLS)
   - `ALTER TABLE profiles ADD COLUMN funnel_ltd_tier text DEFAULT 'none'`

2. Generate and apply migration from schema.sql changes.

3. Create `supabase/functions/github-fetch-issues/index.ts` — reuse `getGitHubToken()` and `fetchFromGitHub()` from `supabase/functions/_shared/github.ts`. Fetches open issues (`GET /repos/{owner}/{name}/issues?state=open&per_page=100`), upserts to `funnel_issues` on `github_issue_id` conflict. Computes deterministic score in same pass. Accepts `{ funnel_repo_id }` in request body.

4. Manual test: seed a `funnel_repos` row, invoke edge function, verify `funnel_issues` populated.

---

## Phase 2 — Scoring Engine + Inbox UI

*Goal: Issues visible and ranked. No AI yet.*

5. Implement deterministic scoring (in the edge function upsert pass):
   ```
   score = recency_weight(updated_at)
          + comment_activity(comments_count)
          + label_weight(is_bug ? 3 : is_feature ? 1 : 0)
          - staleness_penalty(created_at, updated_at)
   ```
   Write `funnel_issues.score` during `github-fetch-issues` upsert.

6. Create `apps/web/app/protected/funnel/repos/page.tsx` — lists `funnel_repos`, button to add a repo. Uses existing GitHub OAuth token to present a repo picker. On selection, inserts to `funnel_repos` and triggers `github-fetch-issues`.
   - `apps/web/app/protected/funnel/repos/actions.ts` — server actions for add/remove repo, trigger sync

7. Create `apps/web/app/protected/funnel/page.tsx` — inbox view.
   - Queries `funnel_issues` LEFT JOIN `funnel_issue_ai`, ordered by `score DESC`
   - Filters: repo, label, is_bug/is_feature
   - Shows: title, repo, score, label badges, AI priority (if enriched), AI reasoning snippet

8. Add "Funnel" nav link to `apps/web/components/main-nav.tsx`.

---

## Phase 3 — AI Layer

*Goal: Issues get AI enrichment on demand (respects quota).*

9. Create `supabase/functions/funnel-ai-enrich/index.ts` — OpenAI call. Takes `{ funnel_issue_id }`. Fetches issue from DB, sends structured prompt, upserts result to `funnel_issue_ai`. Reuse OpenAI client pattern from `supabase/functions/generate-summary/`.

   Prompt structure:
   ```
   You are a senior engineering manager.
   Given: title, description, labels, activity
   Return JSON: priority (1-5), impact_type, reasoning (1-2 sentences), suggested_next_step
   ```

10. Add "Enrich with AI" button on inbox issue rows. Calls `funnel-ai-enrich` edge function. Tracks `ai_enrichments_used_this_period` counter in profiles.

11. Add `ai_enrichments_used_this_period` integer column to `profiles` (migration); increment on each AI call; reset monthly via cron or on billing period start.

---

## Phase 4 — Focus Mode

*Goal: One-click recommended next task.*

12. Create `apps/web/app/protected/funnel/focus/page.tsx` — queries top-scored AI-enriched issue. Shows: title, repo, score, AI priority, reasoning, suggested next step, link to GitHub issue.

13. Add "Focus" link/button as prominent CTA on funnel inbox.

---

## Phase 5 — Monetization + Paywall

*Goal: LTD is purchasable. Paywalls are enforced.*

14. Create two Stripe one-time payment products:
    - `Issue Funnel Starter LTD` — $49
    - `Issue Funnel Pro LTD` — $99
    Note the resulting price IDs as `NEXT_PUBLIC_STRIPE_FUNNEL_STARTER_PRICE_ID` and `NEXT_PUBLIC_STRIPE_FUNNEL_PRO_PRICE_ID`.
    Set inventory limits (150 total across both tiers) via Stripe product inventory.

15. Extend `supabase/functions/stripe-webhook/index.ts` — add branch for `checkout.session.completed` with `mode === 'payment'`. Detect which price was paid → set `profiles.funnel_ltd_tier = 'starter'` or `'pro'`.

16. Add paywall gates in server actions / route pages:
    - Repo add: block if `funnel_repos` count ≥ limit for tier (1 free, 5 starter, ∞ pro)
    - AI enrich: block if `ai_enrichments_used_this_period` ≥ quota for tier (0 free, 30 starter, ∞ pro)
    - Focus mode: show upgrade CTA if `funnel_ltd_tier === 'none'`

17. Extend `supabase/functions/stripe-create-checkout-session/` to accept a `productType` parameter; when `productType === 'funnel'`, use `mode: 'payment'` instead of `mode: 'subscription'`.

18. Create `apps/web/app/protected/funnel/upgrade/page.tsx` — pricing card: Starter LTD vs Pro LTD, "Buy Now" → checkout edge function. Show "X of 150 spots remaining" counter. Reference pattern from `apps/web/app/protected/billing/page.tsx`.

---

## Phase 6 — Launch Prep

*Goal: Publicly accessible, marketed, first sale.*

19. Update `apps/web/app/pricing/` page — add Issue Funnel LTD section. Prominent urgency copy ("limited to 150 spots").

20. Update `apps/web/app/page.tsx` (landing page) — add Issue Funnel value prop section. Core message: *"Stop triaging. Start shipping."*

21. Write Product Hunt launch post. Schedule for a Tuesday 12:01am PST.

22. End-to-end test: sign up → connect GitHub → add repo → view inbox → AI enrich → see focus task → upgrade (Starter LTD) → complete Stripe checkout → confirm `funnel_ltd_tier` updated → access pro features.

---

## Relevant Files

| File | Purpose |
|---|---|
| `supabase/schema.sql` | DB source of truth — extend here first |
| `supabase/functions/_shared/github.ts` | `getGitHubToken()`, `fetchFromGitHub()` to reuse |
| `supabase/functions/github-fetch-commits/index.ts` | Template for new issues edge function |
| `supabase/functions/stripe-webhook/index.ts` | Extend for LTD one-time payment events |
| `supabase/functions/stripe-create-checkout-session/index.ts` | Extend for LTD checkout mode |
| `supabase/functions/generate-summary/index.ts` | OpenAI pattern to reuse for AI enrichment |
| `apps/web/app/protected/billing/page.tsx` | Paywall/upgrade UI pattern to reuse |
| `apps/web/components/main-nav.tsx` | Add Funnel nav link |

---

## Scope Boundaries

**In:** GitHub issue sync, deterministic scoring, AI enrichment (on-demand), focus mode, LTD paywall
**Out (MVP):** Skip/mark-as-working buttons, weekly digest, Slack integration, Kanban, team features

---

## Verification Checkpoints

1. Phase 1 done: Query `funnel_issues` in Supabase Studio — issues populate after edge function invocation
2. Phase 2 done: Inbox loads, issues sorted by score, repo filter works
3. Phase 3 done: AI enrichment persists to `funnel_issue_ai`; counter increments in profiles
4. Phase 4 done: Focus page shows highest-scored enriched issue with full AI output
5. Phase 5 done: Test Stripe LTD checkout (test mode) → `funnel_ltd_tier` updated in profiles → paywall gates respond correctly
6. Phase 6 done: Full end-to-end test from anonymous visitor through first paid upgrade
