# Plan: ShipShow v2 — Focus + Recap

## TL;DR

Strip the app to 3 screens (Focus, Recap, Settings). Edge function scores items from Todoist + GitHub into a unified priority list. Recap auto-assembles completed work into 4 format presets. No email feature at launch — that's a post-launch add-on. Single LTD at $59, 100 spots, generous caps marketed as "unlimited."

**Tagline: "Know what to ship. Show what you shipped."**

---

## Screens

1. **Focus** (`/protected`) — "#1 thing today" hero card + up-next list + quick note input
2. **Recap** (`/protected/recap`) — period toggle, auto-fetched evidence, 4 format presets, copy to clipboard
3. **Settings** (`/protected/settings`) — integrations (GitHub, Todoist), billing/upgrade

---

## Phase 1 — Multi-Source Focus (Edge Function + UI)

### 1a. Edge function: `supabase/functions/compute-focus/index.ts`

API-first design (supports future mobile client). Accepts auth token, returns `{ items: FocusItem[] }`.

FocusItem shape:
```
{
  source: 'todoist' | 'github',
  source_id: string,
  title: string,
  score: number,
  due_date: string | null,
  is_overdue: boolean,
  labels: string[],
  url: string
}
```

Scoring:
- **Todoist tasks**: p1=10, p2=7, p3=4, p4=1 base. +8 overdue, +5 due today, +3 due tomorrow. Filter: only active tasks (not completed).
- **GitHub issues**: Read `funnel_issues.score` directly (already computed by `github-fetch-issues`). Also read `funnel_issue_ai.priority` if enriched and add +2 per priority level.
- Normalize: cap both sources at 0-20 range so neither dominates.
- Sort descending. Return top 20.

Reuses:
- `getTodoistToken()` pattern from `todoist-fetch-data`
- `funnel_issues` table (no re-fetch needed — just query DB)

### 1b. Focus page: rewrite `apps/web/app/protected/page.tsx`

Server component:
- Calls `compute-focus` edge function via fetch (same pattern as existing summary/funnel actions)
- Hero card: #1 item — title, source badge (Todoist/GitHub), score, deep-link button
- "Up next" section: items 2-6 as compact cards
- Quick note input at bottom (reuse existing `QuickNoteForm`, simplified)
- Empty state: "Connect Todoist or GitHub to get started" → link to Settings
- Free tier: shows top 3 items only, blurred items 4+ with upgrade CTA

### 1c. Server action: `apps/web/app/protected/focus-actions.ts`

`getFocusItems()` — calls the edge function, returns typed `FocusItem[]`. Handles auth token forwarding.

---

## Phase 2 — Recap Screen

### 2a. Recap page: `apps/web/app/protected/recap/page.tsx`

Server component with URL-param period toggle (today / this-week / this-month):
- Auto-fetches evidence for selected period:
  - Completed Todoist tasks (via `todoist-fetch-data` with type='tasks', since/until)
  - Git commits (from `commits` table where `committed_at` in range)
  - Notes written (from `notes` table where `created_at` in range)
  - Closed funnel issues (from `funnel_issues` where `state = 'closed'` and `updated_at` in range)
- Shows evidence counts by source
- 4 format preset buttons (replaces audience/channel concept):
  1. **Client Update** — professional, outcome-focused
  2. **Standup** — brief: did / doing / blocked
  3. **Release Notes** — technical, changelog-style
  4. **Build in Public** — narrative, social-media-friendly
- Each button triggers generation → shows result in card with "Copy to clipboard" CTA

### 2b. Server action: `apps/web/app/protected/recap/actions.ts`

`generateRecap(period: 'today'|'this-week'|'this-month', format: string)`:
- Gathers all evidence for period
- Builds prompt with format-specific system instruction (hardcoded per format, no prompt_templates lookup)
- Calls existing `generate-summary` edge function
- Saves to `summaries` table (add `format` column)
- Increments `summaries_used_this_period`
- Returns generated text

Usage gating (same pattern as existing `generateSummary`):
- Free: 3 recaps/month
- LTD: 50/month (marketed as "unlimited")

### 2c. Recap result component: `apps/web/app/protected/recap/recap-result.tsx`

Client component:
- Displays generated text
- "Copy to clipboard" button (navigator.clipboard)
- "Regenerate" button
- Success toast on copy

### 2d. Schema changes (migration)

```sql
ALTER TABLE summaries ADD COLUMN IF NOT EXISTS format text;
ALTER TABLE summaries ALTER COLUMN audience_id DROP NOT NULL;
```

---

## Phase 3 — Simplify Nav + Settings + Redirects

### 3a. Update nav: `apps/web/components/main-nav.tsx` and `mobile-nav.tsx`

3 items:
- Focus (Crosshair icon) → `/protected`
- Recap (FileText icon) → `/protected/recap`
- Settings (Settings icon) → `/protected/settings`

### 3b. Settings page: `apps/web/app/protected/settings/page.tsx`

Two sections:
1. **Integrations** — GitHub + Todoist connection status + connect buttons (reuse existing integration UI from `apps/web/app/protected/integrations/page.tsx`)
2. **Billing** — current plan, usage bars (recaps + enrichments), upgrade button or manage subscription (reuse existing billing UI from `apps/web/app/protected/billing/page.tsx`)

### 3c. Redirects

- `/protected/funnel` → `/protected` (Focus)
- `/protected/summaries` → `/protected/recap`
- `/protected/billing` → `/protected/settings`
- `/protected/dashboard` → `/protected`
- Old pages stay accessible by direct URL (no code deleted)

---

## Phase 4 — Pricing + LTD

### 4a. Tier structure

| | Free | Ship LTD — $59 |
|---|---|---|
| Sources | 1 (GitHub OR Todoist) | All |
| Focus list | Top 3 | Full list (20) |
| Recaps/month | 3 | "Unlimited" (50 cap) |
| AI enrichments/month | 3 | "Unlimited" (50 cap) |
| **Spots** | — | **100 total** |
| **Scope** | — | **Launch features only** |

Future features (email recaps, mobile, new integrations) can be subscription-only or LTD add-on.

LTD terms: "Includes all features available at time of purchase."

### 4b. AI cost math

gpt-4o-mini: ~$0.0006 per recap call. 100 LTD users × 50 recaps/month = $3/month total AI cost. $5,900 LTD revenue covers decades. Caps are for perceived value, not cost protection.

### 4c. Implementation

- One Stripe product: "ShipShow Ship LTD", price $59, `mode: 'payment'`
- Rename column: `funnel_ltd_tier` → `ltd_tier` (migration)
- Extend `stripe-webhook/index.ts`: handle `checkout.session.completed` where `mode === 'payment'` → set `profiles.ltd_tier = 'ship'`
- Extend `stripe-create-checkout-session/index.ts`: accept `mode` param, use `mode: 'payment'` when `productType === 'ltd'`
- New env var: `NEXT_PUBLIC_STRIPE_SHIP_LTD_PRICE_ID`

### 4d. Gate logic (shared helper)

Create `apps/web/lib/gates.ts`:
```typescript
isPaid(profile) → profile.ltd_tier === 'ship' || profile.subscription_status === 'active'
getRecapLimit(profile) → isPaid ? 50 : 3
getEnrichmentLimit(profile) → isPaid ? 50 : 3
getSourceLimit(profile) → isPaid ? Infinity : 1
getFocusLimit(profile) → isPaid ? 20 : 3
```

Used by: recap actions, focus actions, funnel actions, settings page.

### 4e. Upgrade UI

In Settings billing section: "Ship LTD — $59 lifetime. X of 100 spots left." Spot counter: `SELECT COUNT(*) FROM profiles WHERE ltd_tier = 'ship'`.

---

## Phase 5 — Landing Page

### 5a. Rewrite `apps/web/app/page.tsx`

Hero: **"Know what to ship. Show what you shipped."**

Two-column feature section:
- Left: Focus — "Start your day knowing exactly what matters"
- Right: Recap — "End your day with proof of what you shipped"

CTA: "Start free" → sign up
LTD banner: "$59 lifetime — X of 100 spots left"

### 5b. Simplify `apps/web/app/pricing/page.tsx`

Free vs $59 LTD. Single comparison table. Spot counter.

---

## Post-Launch: Email Recap Phase

After launch, if traction warrants:

### Email preferences (profile columns)
- `email_recap_enabled boolean DEFAULT false`
- `email_recap_frequency text DEFAULT 'weekly'` — 'daily' or 'weekly'
- `email_recap_format text DEFAULT 'standup'` — which preset
- `email_recap_day integer DEFAULT 1` — day of week for weekly (1=Monday)
- `email_recap_time text DEFAULT '18:00'` — preferred send time (UTC)
- `email_recap_recipients text[]` — email addresses (defaults to self)

### Settings UI
Add "Email Recap" section to Settings: toggle, frequency, format picker, time picker, recipient list.

### Edge functions
- `supabase/functions/send-recap-email/index.ts` — cron-triggered (hourly via pg_cron), finds users scheduled for this hour, generates recap via OpenAI, sends via Resend API, saves to summaries table
- `supabase/functions/send-one-off-email/index.ts` — for "email this recap" button on Recap screen, sends existing summary text to specified recipients

### Resend setup
- `RESEND_API_KEY` env var in Supabase edge function secrets
- Verified sender domain or Resend default sender
- Simple HTML email template (minimal design)

### Pricing decision
Can be LTD-included (goodwill / retention) or subscription-only (new revenue stream).

---

## File Inventory

### New files
- `supabase/functions/compute-focus/index.ts` — multi-source scoring edge function
- `apps/web/app/protected/focus-actions.ts` — server action calling compute-focus
- `apps/web/app/protected/recap/page.tsx` — Recap screen
- `apps/web/app/protected/recap/actions.ts` — generateRecap action
- `apps/web/app/protected/recap/recap-result.tsx` — result display + copy
- `apps/web/app/protected/settings/page.tsx` — Settings (integrations + billing)
- `apps/web/app/protected/settings/actions.ts` — settings actions
- `apps/web/lib/gates.ts` — paywall gate helpers
- Migration for schema changes

### Modified files
- `apps/web/app/protected/page.tsx` — rewrite as Focus screen
- `apps/web/components/main-nav.tsx` — 3 nav items
- `apps/web/components/mobile-nav.tsx` — 3 nav items
- `apps/web/app/page.tsx` — new landing page
- `apps/web/app/pricing/page.tsx` — simplified pricing
- `supabase/schema.sql` — format column, ltd_tier rename, audience_id nullable
- `supabase/functions/stripe-webhook/index.ts` — handle one-time payment
- `supabase/functions/stripe-create-checkout-session/index.ts` — payment mode

### Kept as-is (used under the hood)
- `supabase/functions/generate-summary/index.ts` — reused by Recap
- `supabase/functions/todoist-fetch-data/index.ts` — reused by Focus + Recap
- `supabase/functions/github-fetch-issues/index.ts` — populates funnel_issues for Focus
- `supabase/functions/funnel-ai-enrich/index.ts` — optional deep analysis
- All auth, Stripe infra, OAuth connections

### Hidden from nav but not deleted
- All existing pages under /protected/ (projects, notes, repos, audiences, summaries, messages, funnel, billing)

---

## Verification

1. `compute-focus` edge function returns ranked items from Todoist + GitHub
2. Focus screen shows hero card + up-next list; empty state works
3. Free user sees top 3 focus items only; blurred upgrade CTA for rest
4. Recap generates in all 4 formats; copy-to-clipboard works
5. Free user gated at 3 recaps/month
6. LTD purchase (Stripe test) → `ltd_tier = 'ship'` → all gates open
7. Settings shows integrations + billing + upgrade CTA
8. Landing page communicates Focus + Recap value prop
9. Old routes redirect correctly; old pages still accessible by direct URL

---

## Decisions

- Edge function for scoring (API-first, supports future mobile client)
- 4 format presets replace audiences + channels (simpler mental model)
- Generous caps (50/50) marketed as "unlimited" (protects AI costs without feeling restrictive)
- LTD covers launch features only; future features (email, mobile) may require add-on
- gpt-4o-mini everywhere (good enough, 10x cheaper than gpt-4o)
- Old pages hidden, not deleted (zero risk, easy to bring back)
- No email feature at launch (post-launch add-on, documented above)
- "Spots" = hard cap on LTD sales (100), creates real urgency, bounds downside
