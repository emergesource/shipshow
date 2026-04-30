import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import {
  GitBranch,
  ListTodo,
  CheckCircle2,
  CreditCard,
  Zap,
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
      <div className="border-b-2 border-[#1A1A1A] pb-5">
        <h1 className="text-5xl font-black text-[#1A1A1A] tracking-tight leading-none">
          SETTINGS
        </h1>
      </div>

      {/* ── Integrations ─────────────────────────────────────────────────── */}
      <section className="space-y-4">
        <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest">
          Integrations
        </p>

        <div className="grid sm:grid-cols-2 gap-4">
          {/* GitHub */}
          <div className="border-2 border-[#1A1A1A]">
            <div className="bg-[#1A1A1A] px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-[#F4EEE0]" />
                <span className="font-mono text-xs font-black text-[#F4EEE0] uppercase tracking-widest">GitHub</span>
              </div>
              {data?.github && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-black text-[#F4EEE0]/40 uppercase tracking-widest">
                  <CheckCircle2 className="h-3 w-3" />
                  Connected
                </span>
              )}
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-[#1A1A1A]/50 leading-snug">
                Sync issues and commits into your Focus list and Recaps.
              </p>
              <div className="flex flex-col gap-2">
                <Link
                  href="/protected/repositories/connect"
                  className="inline-flex items-center justify-center border-2 border-[#1A1A1A] font-black text-sm text-[#1A1A1A] px-4 py-2 hover:bg-[#1A1A1A] hover:text-[#F4EEE0] transition-colors"
                >
                  {data?.github ? "Manage repositories" : "Connect GitHub"}
                </Link>
                {data?.github && (
                  <Link
                    href="/protected/funnel/repos"
                    className="inline-flex items-center justify-center text-xs font-mono font-bold text-[#1A1A1A]/40 hover:text-[#C0392B] transition-colors py-1"
                  >
                    Sync issues
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Todoist */}
          <div className="border-2 border-[#1A1A1A]">
            <div className="bg-[#1A1A1A] px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ListTodo className="h-4 w-4 text-[#F4EEE0]" />
                <span className="font-mono text-xs font-black text-[#F4EEE0] uppercase tracking-widest">Todoist</span>
              </div>
              {data?.todoist && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-black text-[#F4EEE0]/40 uppercase tracking-widest">
                  <CheckCircle2 className="h-3 w-3" />
                  Connected
                </span>
              )}
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-[#1A1A1A]/50 leading-snug">
                Pull priority tasks into your Focus list and Recaps.
              </p>
              <Link
                href="/protected/integrations/todoist/connect"
                className="inline-flex items-center justify-center border-2 border-[#1A1A1A] font-black text-sm text-[#1A1A1A] px-4 py-2 hover:bg-[#1A1A1A] hover:text-[#F4EEE0] transition-colors"
              >
                {data?.todoist ? "Reconnect Todoist" : "Connect Todoist"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Plan & Usage ─────────────────────────────────────────────────── */}
      <section className="space-y-4">
        <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest">
          Plan &amp; Usage
        </p>

        <div className="border-2 border-[#1A1A1A]">
          {/* Plan header strip */}
          <div className="bg-[#1A1A1A] px-5 py-3 flex items-center justify-between">
            <span className="font-mono text-xs font-black text-[#F4EEE0] uppercase tracking-widest">
              {isLtd ? "Ship LTD" : isSubscribed ? "Individual" : "Free"}
            </span>
            {isSubscribed && !isLtd && (
              <form action={createPortalSession}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-black text-[#F4EEE0]/50 hover:text-[#F4EEE0] transition-colors"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Manage
                </button>
              </form>
            )}
          </div>
          {/* Plan body */}
          <div className="p-6 space-y-6">
            <p className="font-mono text-xs text-[#1A1A1A]/40">
              {isPaid
                ? "50 recaps · 50 AI enrichments per month"
                : "3 recaps · 3 AI enrichments per month"}
            </p>
            <div className="space-y-4 border-t-2 border-[#1A1A1A]/10 pt-4">
              <UsageBar label="Recaps this month" used={recapUsed} limit={recapLimit} />
              <UsageBar
                label="AI enrichments this month"
                used={enrichUsed}
                limit={enrichLimit}
              />
            </div>
          </div>
        </div>

        {/* Upgrade CTA — free users only */}
        {!isPaid && (
          <div className="bg-[#1A1A1A] p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-4xl font-black text-[#F4EEE0] leading-tight">
                Ship LTD — $59
              </p>
              <p className="text-sm text-[#F4EEE0]/50 leading-relaxed">
                50 recaps/month, full Focus list, AI enrichments. Pay once, use forever.
              </p>
              <p className="font-mono text-xs font-black text-[#F4EEE0]/30">
                {spotsLeft} of 100 spots left
              </p>
            </div>
            <form action={createCheckoutSession}>
              <input
                type="hidden"
                name="priceId"
                value={process.env.NEXT_PUBLIC_STRIPE_SHIP_LTD_PRICE_ID ?? process.env.NEXT_PUBLIC_STRIPE_INDIVIDUAL_PRICE_ID}
              />
              <input type="hidden" name="productType" value="ltd" />
              <button
                type="submit"
                className="inline-flex items-center gap-2 bg-[#F4EEE0] text-[#1A1A1A] font-black text-sm px-8 py-3 hover:bg-[#C0392B] hover:text-white transition-colors"
              >
                <Zap className="h-4 w-4" />
                Get Ship LTD — $59
              </button>
            </form>
          </div>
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
      <div className="flex items-center justify-between">
        <span className="text-sm text-[#1A1A1A]/50">{label}</span>
        <span className="font-mono tabular-nums text-xs text-[#1A1A1A]/30">
          {used} / {limit}
        </span>
      </div>
      <div className="w-full bg-[#1A1A1A]/10 h-1.5">
        <div
          className={`h-1.5 transition-all ${
            pct >= 100 ? "bg-destructive" : "bg-[#C0392B]"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
