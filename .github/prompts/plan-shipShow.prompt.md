# Shipshow Launch Plan

## Status: Ready to plan. Not ready to be precious.

The core loop works. Someone can connect GitHub or Todoist, see a prioritized focus list, generate a recap in 4 formats, and copy it somewhere useful. Billing is live. The design is credible. Ship it.

---

## Before Launch — Non-Negotiable (Days 1–3)

### 1. Kill the dual-flow confusion
The old `summaries/` + `audiences/` + `messages/` flow exists alongside Recap. A new user will stumble into it and not understand the relationship.

**Decision needed:** Pick one and make it the product.
- Option A: Redirect `/protected/summaries` → `/protected/recap`. Hide audiences in nav entirely.
- Option B: Surface summaries as "saved recaps" under a Recap history tab.

Recommendation: Option A. Recap is the cleaner, faster experience.

### 2. Three-step first-run onboarding
First login currently drops the user on a blank Focus page saying "connect an integration." No context. No direction.

Build a lightweight first-run sequence:
1. **Connect** — one prompt: GitHub or Todoist (link to Settings)
2. **See your Focus** — after connection, redirect back with "Here's what we found"
3. **Generate your first Recap** — inline CTA after first focus load

This does not need to be a wizard. Empty state copy + one well-placed button per step is enough.

### 3. Reframe channel UI
Messages are generated and stored but go nowhere. The "channels" concept implies direct posting — which doesn't exist. 

Fix the framing: replace any "send" language with "copy for [Slack / LinkedIn / email]". Make copy-to-clipboard the obvious action. Remove or deprioritize the channels table surface until posting is real.

---

## Launch Targets

### Who
Indie developers and small teams who:
- Ship regularly but never communicate it
- Have GitHub as their source of truth
- Feel guilty about not posting updates

**Not:** enterprise, agencies, non-technical founders (yet)

### Where to announce
- [ ] X / Twitter — build-in-public thread showing the actual Focus + Recap flow
- [ ] Hacker News Show HN — lead with "I built this for myself"
- [ ] Product Hunt — coordinate with a few early users for Day 1 support
- [ ] Indie Hackers — post in milestones

### Offer at launch
- Ship LTD: $59 one-time, 100 spots
- Current spot count visible on pricing page ✅
- Stripe checkout wired ✅

---

## Post-Launch Backlog (Prioritized)

### P1 — Do before month 2
- [ ] Onboarding sequence (see above)
- [ ] Dual-flow cleanup
- [ ] Error boundaries on summaries page fetch failures
- [ ] Email confirmation / welcome email via Resend (even just a plain-text "you're in")

### P2 — Do when users ask
- [ ] Slack posting (webhook URL in settings → one-click send from Recap)
- [ ] Recap history / saved recaps page
- [ ] GitHub project/milestone filtering in Recap
- [ ] Todoist project scoping in Focus

### P3 — Validate first, build second
- [ ] LinkedIn OAuth + posting
- [ ] Team accounts / shared projects
- [ ] Weekly digest email (Resend + cron)
- [ ] Public profile / share link for recaps

---

## What to NOT build before launch

- Real-time collaboration
- Analytics dashboard
- Deep notification system
- Mobile app
- Any billing complexity beyond current LTD

---

## North Star Metric

**Recaps generated per user in first 7 days.**

If someone generates 3+ recaps in week 1, they've felt the value. Track this. Optimize for it before anything else.

---

## Open Questions

- Do we keep `summaries/` or redirect to `recap/`?
- What's the onboarding trigger — email confirmation or first login?
- LTD cap at 100 — is that firm or soft?
- Any beta users to seed before public launch?
