import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Settings,
  GitBranch,
  ListTodo,
  CheckCircle2,
  CreditCard,
  Zap,
  Sparkles,
} from "lucide-react";
import {
  createCheckoutSession,
  createPortalSession,
} from "@/app/protected/billing/actions";

export const dynamic = "force-dynamic";

async function getUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) redirect("/auth/login");
  return data.claims;
}

async function getPageData() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [githubConn, todoistConn, profile, ltdCount] = await Promise.all([
    supabase
      .from("oauth_connections")
      .select("id")
      .eq("user_id", user.id)
      .eq("provider", "github")
      .single(),
    supabase
      .from("oauth_connections")
      .select("id")
      .eq("user_id", user.id)
      .eq("provider", "todoist")
      .single(),
    supabase
      .from("profiles")
      .select(
        "subscription_status, subscription_plan, subscription_current_period_end, summaries_used_this_period, ltd_tier, ai_enrichments_used_this_period"
      )
      .eq("id", user.id)
      .single(),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("ltd_tier", "ship"),
  ]);

  return {
    github: !!githubConn.data,
    todoist: !!todoistConn.data,
    profile: profile.data,
    spotsUsed: ltdCount.count ?? 0,
  };
}

export default async function SettingsPage() {
  await getUser();
  const data = await getPageData();

  const profile = data?.profile;
  const isLtd = profile?.ltd_tier === "ship";
  const isSubscribed = profile?.subscription_status === "active";
  const isPaid = isLtd || isSubscribed;

  const spotsUsed = data?.spotsUsed ?? 0;
  const spotsLeft = Math.max(0, 100 - spotsUsed);

  const recapUsed = profile?.summaries_used_this_period ?? 0;
  const enrichUsed = profile?.ai_enrichments_used_this_period ?? 0;
  const recapLimit = isPaid ? 50 : 3;
  const enrichLimit = isPaid ? 50 : 3;

  return (
    <div className="space-y-10 max-w-3xl mx-auto">
      {/* Header */}
      <div className="space-y-0.5">
        <h1 className="font-mono text-4xl font-bold flex items-center gap-3">
          <Settings className="h-8 w-8 text-primary" />
          Settings
        </h1>
      </div>

      {/* ── Integrations ─────────────────────────────────────────────────── */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          Integrations
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          {/* GitHub */}
          <Card className="p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div className="p-2.5 bg-primary/10 rounded-lg">
                <GitBranch className="h-5 w-5 text-primary" />
              </div>
              {data?.github && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected
                </span>
              )}
            </div>
            <div className="space-y-1">
              <p className="font-mono font-semibold">GitHub</p>
              <p className="text-sm text-muted-foreground leading-snug">
                Sync issues and commits into your Focus list and Recaps.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Link href="/protected/repositories/connect">
                <Button
                  variant={data?.github ? "outline" : "default"}
                  size="sm"
                  className="w-full"
                >
                  {data?.github ? "Manage repositories" : "Connect GitHub"}
                </Button>
              </Link>
              {data?.github && (
                <Link href="/protected/funnel/repos">
                  <Button variant="ghost" size="sm" className="w-full text-xs">
                    Sync issues
                  </Button>
                </Link>
              )}
            </div>
          </Card>

          {/* Todoist */}
          <Card className="p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div className="p-2.5 bg-orange-500/10 rounded-lg">
                <ListTodo className="h-5 w-5 text-orange-500" />
              </div>
              {data?.todoist && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected
                </span>
              )}
            </div>
            <div className="space-y-1">
              <p className="font-mono font-semibold">Todoist</p>
              <p className="text-sm text-muted-foreground leading-snug">
                Pull priority tasks into your Focus list and Recaps.
              </p>
            </div>
            <Link href="/protected/integrations/todoist/connect">
              <Button
                variant={data?.todoist ? "outline" : "default"}
                size="sm"
                className="w-full"
              >
                {data?.todoist ? "Reconnect Todoist" : "Connect Todoist"}
              </Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* ── Billing ───────────────────────────────────────────────────────── */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          Plan &amp; Usage
        </h2>

        <Card className="p-6 space-y-6">
          {/* Plan badge */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="font-mono font-semibold text-lg">
                {isLtd ? "Ship LTD" : isSubscribed ? "Individual" : "Free"}
              </p>
              <p className="text-sm text-muted-foreground">
                {isPaid
                  ? "50 recaps · 50 AI enrichments per month"
                  : "3 recaps · 3 AI enrichments per month"}
              </p>
            </div>
            {isSubscribed && !isLtd && (
              <form action={createPortalSession}>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <CreditCard className="h-3.5 w-3.5" />
                  Manage
                </Button>
              </form>
            )}
          </div>

          {/* Usage bars */}
          <div className="space-y-4 pt-2 border-t border-border/60">
            <UsageBar label="Recaps this month" used={recapUsed} limit={recapLimit} />
            <UsageBar
              label="AI enrichments this month"
              used={enrichUsed}
              limit={enrichLimit}
            />
          </div>
        </Card>

        {/* Upgrade CTA */}
        {!isPaid && (
          <Card className="p-6 space-y-4 border-primary/20 bg-primary/3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="font-mono font-semibold text-lg">
                  Ship LTD —{" "}
                  <span className="text-primary">$59 lifetime</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  50 recaps/month, full Focus list, AI enrichments. Pay once,
                  use forever.
                </p>
                <p className="text-xs font-mono text-primary/80 font-medium">
                  {spotsLeft} of 100 spots left
                </p>
              </div>
              <Sparkles className="h-6 w-6 text-primary shrink-0 mt-0.5" />
            </div>
            <form action={createCheckoutSession}>
              <input
                type="hidden"
                name="priceId"
                value={process.env.NEXT_PUBLIC_STRIPE_SHIP_LTD_PRICE_ID ?? process.env.NEXT_PUBLIC_STRIPE_INDIVIDUAL_PRICE_ID}
              />
              <input type="hidden" name="productType" value="ltd" />
              <Button className="gap-2 w-full sm:w-auto">
                <Zap className="h-4 w-4" />
                Get Ship LTD — $59
              </Button>
            </form>
          </Card>
        )}
      </section>
    </div>
  );
}

function UsageBar({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number;
}) {
  const pct = Math.min((used / limit) * 100, 100);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums text-xs">
          {used} / {limit}
        </span>
      </div>
      <div className="w-full bg-muted rounded-full h-1.5">
        <div
          className={`h-1.5 rounded-full transition-all ${
            pct >= 100 ? "bg-destructive" : pct >= 80 ? "bg-amber-500" : "bg-primary"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
