import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import { Crosshair, FileText, ArrowRight, Zap, Rocket } from "lucide-react";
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

export default async function Home() {
  const spotsUsed = await getSpotCount();
  const spotsLeft = Math.max(0, 100 - spotsUsed);

  return (
    <main className="min-h-screen flex flex-col">
      {/* LTD banner */}
      <div className="bg-primary text-primary-foreground text-center py-2 text-sm font-mono font-medium">
        Launch special — $59 lifetime · {spotsLeft} of 100 spots left ·{" "}
        <Link href="/pricing" className="underline underline-offset-2">
          Learn more
        </Link>
      </div>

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
              className="font-mono text-sm font-medium hover:text-primary transition-colors"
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
        <div className="max-w-5xl mx-auto space-y-24">
          {/* Hero */}
          <div className="text-center space-y-8 pt-8">
            <h1 className="font-mono text-5xl md:text-7xl font-bold tracking-tight leading-tight">
              Know what to ship.
              <br />
              <span className="text-primary">Show what you shipped.</span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Turn your notes and commits into clear, confident updates — for
              whoever needs to hear them.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Link href="/auth/sign-up">
                <Button size="lg" className="text-lg px-10 h-14 gap-2">
                  Start free
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button
                  variant="outline"
                  size="lg"
                  className="text-lg px-10 h-14 gap-2"
                >
                  <Zap className="h-5 w-5" />
                  Ship LTD — $59
                </Button>
              </Link>
            </div>
            <p className="text-sm text-muted-foreground">
              Free to start. No credit card required.
            </p>
          </div>

          {/* Two-column features */}
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-5 p-8 rounded-2xl border bg-card">
              <div className="p-3 bg-primary/10 rounded-xl w-fit">
                <Crosshair className="h-7 w-7 text-primary" />
              </div>
              <div className="space-y-2">
                <h2 className="font-mono text-2xl font-bold">Focus</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  Start your day knowing exactly what matters.
                </p>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Shipshow scores your open GitHub issues and Todoist tasks into a
                single priority list. No more wondering what to work on first.
              </p>
            </div>

            <div className="space-y-5 p-8 rounded-2xl border bg-card">
              <div className="p-3 bg-primary/10 rounded-xl w-fit">
                <FileText className="h-7 w-7 text-primary" />
              </div>
              <div className="space-y-2">
                <h2 className="font-mono text-2xl font-bold">Recap</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  End your day with proof of what you shipped.
                </p>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Pick a period, pick a format — standup, client update, release
                notes, or build-in-public post. Shipshow assembles the evidence
                and writes the update.
              </p>
            </div>
          </div>

          {/* Final CTA */}
          <div className="text-center space-y-6 py-8">
            <h2 className="font-mono text-3xl md:text-4xl font-bold">
              Your work deserves a better story.
            </h2>
            <p className="text-xl text-muted-foreground">
              Start free. Upgrade when you&apos;re ready.
            </p>
            <Link href="/auth/sign-up">
              <Button size="lg" className="text-lg px-10 h-14 gap-2">
                Get started free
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
            <Link
              href="/pricing"
              className="hover:text-foreground transition-colors"
            >
              Pricing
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

