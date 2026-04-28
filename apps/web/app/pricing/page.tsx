import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check, X, Rocket, Zap, ArrowRight } from "lucide-react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

async function getSpotCount(): Promise<number> {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    const { count } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("ltd_tier", "ship");
    return count ?? 0;
  } catch {
    return 0;
  }
}

export default async function PricingPage() {
  const spotsUsed = await getSpotCount();
  const spotsLeft = Math.max(0, 100 - spotsUsed);
  const soldOut = spotsLeft === 0;

  return (
    <main className="min-h-screen flex flex-col">
      <nav className="w-full border-b border-b-foreground/10">
        <div className="max-w-6xl mx-auto flex justify-between items-center p-4 px-6">
          <Link
            href="/"
            className="font-mono font-semibold text-xl flex items-center gap-2"
          >
            <Rocket className="h-6 w-6" />
            <span>SHIPSHOW</span>
          </Link>
          <div className="flex items-center gap-6">
            <Link
              href="/pricing"
              className="font-mono text-sm font-medium text-primary"
            >
              Pricing
            </Link>
            <ThemeSwitcher />
            <Link href="/auth/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/auth/sign-up">
              <Button size="sm">Sign up free</Button>
            </Link>
          </div>
        </div>
      </nav>

      <div className="flex-1 px-6 py-16">
        <div className="max-w-5xl mx-auto space-y-16">
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="font-mono text-4xl md:text-6xl font-bold">
              Simple pricing
            </h1>
            <p className="text-xl text-muted-foreground max-w-xl mx-auto">
              Start free. One lifetime upgrade. No recurring fees.
            </p>
          </div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Free */}
            <Card className="p-8 flex flex-col border-2">
              <div className="space-y-6 flex-1">
                <div className="space-y-2">
                  <h2 className="font-mono text-2xl font-bold">Free</h2>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-5xl font-bold">$0</span>
                  </div>
                  <p className="text-muted-foreground text-sm">
                    Try it out. No credit card.
                  </p>
                </div>

                <ul className="space-y-3 pt-2">
                  <li className="flex items-start gap-3 text-sm">
                    <Check className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    1 connected source (GitHub or Todoist)
                  </li>
                  <li className="flex items-start gap-3 text-sm">
                    <Check className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    Top 3 Focus items
                  </li>
                  <li className="flex items-start gap-3 text-sm">
                    <Check className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    3 Recaps / month
                  </li>
                  <li className="flex items-start gap-3 text-sm">
                    <Check className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    3 AI enrichments / month
                  </li>
                  <li className="flex items-start gap-3 text-sm text-muted-foreground/60">
                    <X className="h-4 w-4 shrink-0 mt-0.5" />
                    All 4 Recap formats
                  </li>
                  <li className="flex items-start gap-3 text-sm text-muted-foreground/60">
                    <X className="h-4 w-4 shrink-0 mt-0.5" />
                    Full Focus list (20 items)
                  </li>
                </ul>
              </div>

              <Link href="/auth/sign-up" className="mt-8 block">
                <Button variant="outline" size="lg" className="w-full">
                  Start free
                </Button>
              </Link>
            </Card>

            {/* Ship LTD */}
            <Card className="p-8 flex flex-col border-2 border-primary relative overflow-hidden shadow-lg">
              <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs font-mono font-semibold px-4 py-1.5">
                {soldOut ? "SOLD OUT" : `${spotsLeft} LEFT`}
              </div>

              <div className="space-y-6 flex-1">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h2 className="font-mono text-2xl font-bold">Ship LTD</h2>
                    <Zap className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-5xl font-bold">$59</span>
                    <span className="text-muted-foreground text-sm font-mono">
                      one-time
                    </span>
                  </div>
                  <p className="text-muted-foreground text-sm">
                    Pay once. All features, forever.{" "}
                    {!soldOut && (
                      <span className="text-primary font-medium">
                        {spotsLeft} of 100 spots left.
                      </span>
                    )}
                  </p>
                </div>

                <ul className="space-y-3 pt-2">
                  <li className="flex items-start gap-3 text-sm font-medium">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2.5} />
                    GitHub + Todoist (both sources)
                  </li>
                  <li className="flex items-start gap-3 text-sm font-medium">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2.5} />
                    Full Focus list — top 20 items
                  </li>
                  <li className="flex items-start gap-3 text-sm font-medium">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2.5} />
                    50 Recaps / month
                  </li>
                  <li className="flex items-start gap-3 text-sm font-medium">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2.5} />
                    50 AI enrichments / month
                  </li>
                  <li className="flex items-start gap-3 text-sm font-medium">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2.5} />
                    All 4 Recap formats
                  </li>
                  <li className="flex items-start gap-3 text-sm text-muted-foreground">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2.5} />
                    All features available at launch
                  </li>
                </ul>
              </div>

              {soldOut ? (
                <Button disabled size="lg" className="w-full mt-8">
                  Sold out
                </Button>
              ) : (
                <Link href="/auth/sign-up?next=/protected/settings" className="mt-8 block">
                  <Button size="lg" className="w-full gap-2">
                    <Zap className="h-4 w-4" />
                    Get Ship LTD — $59
                  </Button>
                </Link>
              )}
            </Card>
          </div>

          {/* Comparison table */}
          <div className="max-w-3xl mx-auto space-y-6">
            <h2 className="font-mono text-2xl font-bold text-center">
              Compare plans
            </h2>

            <div className="rounded-xl border overflow-hidden">
              <div className="grid grid-cols-3 bg-muted/50 px-6 py-3 text-xs font-mono font-semibold uppercase tracking-widest text-muted-foreground">
                <div>Feature</div>
                <div className="text-center">Free</div>
                <div className="text-center text-primary">Ship LTD</div>
              </div>

              {[
                { label: "Connected sources", free: "1", ltd: "All" },
                { label: "Focus list items", free: "3", ltd: "20" },
                { label: "Recaps / month", free: "3", ltd: "50" },
                { label: "AI enrichments / month", free: "3", ltd: "50" },
                { label: "Recap formats", free: "All 4", ltd: "All 4" },
                { label: "GitHub integration", free: true, ltd: true },
                { label: "Todoist integration", free: false, ltd: true },
                { label: "Price", free: "$0", ltd: "$59 once" },
              ].map(({ label, free, ltd }) => (
                <div
                  key={label}
                  className="grid grid-cols-3 px-6 py-3.5 border-t text-sm items-center"
                >
                  <div className="text-muted-foreground">{label}</div>
                  <div className="text-center">
                    {typeof free === "boolean" ? (
                      free ? (
                        <Check className="h-4 w-4 mx-auto text-muted-foreground" />
                      ) : (
                        <X className="h-4 w-4 mx-auto text-muted-foreground/40" />
                      )
                    ) : (
                      <span className="font-mono">{free}</span>
                    )}
                  </div>
                  <div className="text-center">
                    {typeof ltd === "boolean" ? (
                      ltd ? (
                        <Check className="h-4 w-4 mx-auto text-primary" strokeWidth={2.5} />
                      ) : (
                        <X className="h-4 w-4 mx-auto text-muted-foreground/40" />
                      )
                    ) : (
                      <span className="font-mono font-semibold">{ltd}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FAQ */}
          <div className="max-w-3xl mx-auto space-y-4">
            <h2 className="font-mono text-2xl font-bold text-center">
              Questions
            </h2>
            <Card className="p-6 space-y-1">
              <p className="font-mono font-semibold text-sm">
                What does &quot;lifetime&quot; mean?
              </p>
              <p className="text-sm text-muted-foreground">
                Pay once, use forever. Includes all features available at time
                of purchase. Future premium features (like email recaps) may be
                separate.
              </p>
            </Card>
            <Card className="p-6 space-y-1">
              <p className="font-mono font-semibold text-sm">
                Why only 100 spots?
              </p>
              <p className="text-sm text-muted-foreground">
                This is a launch offer. We&apos;re limiting spots to keep early
                adopters close and ensure we can support everyone well.
              </p>
            </Card>
            <Card className="p-6 space-y-1">
              <p className="font-mono font-semibold text-sm">
                What counts as a &quot;recap&quot;?
              </p>
              <p className="text-sm text-muted-foreground">
                Each time you generate a new recap (standup, client update, etc.)
                counts as one. The counter resets monthly.
              </p>
            </Card>
          </div>

          {/* Final CTA */}
          <div className="text-center space-y-6 py-8">
            <h2 className="font-mono text-3xl font-bold">
              Know what to ship. Show what you shipped.
            </h2>
            <Link href="/auth/sign-up">
              <Button size="lg" className="text-lg px-10 h-14 gap-2">
                Start free
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <footer className="w-full border-t py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <p className="font-mono font-semibold">SHIPSHOW</p>
          <p>Know what to ship. Show what you shipped.</p>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <Link
              href="/auth/login"
              className="hover:text-foreground transition-colors"
            >
              Log in
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
