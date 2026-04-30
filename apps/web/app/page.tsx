import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { ArrowRight } from "lucide-react";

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

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <main className="min-h-screen flex flex-col bg-[#F4EEE0]">
      {/* Nav */}
      <nav className="w-full border-b-2 border-[#1A1A1A] bg-[#F4EEE0]">
        <div className="max-w-6xl mx-auto flex justify-between items-center py-4 px-6">
          <Link
            href="/"
            className="font-mono text-xl font-black tracking-tight text-[#1A1A1A]"
          >
            SHIPSHOW
          </Link>
          <div className="flex items-center gap-6">
            <Link
              href="/pricing"
              className="text-sm font-bold text-[#1A1A1A]/50 hover:text-[#C0392B] transition-colors"
            >
              Pricing
            </Link>
            <Link
              href="/auth/login"
              className="text-sm font-bold text-[#1A1A1A]/50 hover:text-[#C0392B] transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/auth/sign-up"
              className="bg-[#1A1A1A] text-[#F4EEE0] text-sm font-black px-5 py-2 hover:bg-[#C0392B] transition-colors"
            >
              Start free →
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero band */}
      <section className="bg-[#C0392B] py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-6xl md:text-8xl font-black text-white leading-[0.88] tracking-tight">
            Know what
            <br />
            to ship.
            <br />
            <span className="text-[#F4EEE0]/90">
              Show what
              <br />
              you shipped.
            </span>
          </h1>
          <p className="mt-8 text-base md:text-lg text-white/70 max-w-lg leading-relaxed">
            Turn your notes and commits into clear, confident updates — for
            your team, your clients, or the world.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4">
            <Link
              href="/auth/sign-up"
              className="inline-flex items-center justify-center gap-2 bg-white text-[#C0392B] font-black text-base px-8 py-4 hover:bg-[#F4EEE0] transition-colors"
            >
              Start free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center justify-center gap-2 border-2 border-white/50 text-white font-bold text-base px-8 py-4 hover:border-white hover:bg-white/10 transition-colors"
            >
              Ship LTD — $59 →
            </Link>
          </div>
          <p className="mt-5 font-mono text-xs text-white/40">
            Free to start · {spotsLeft} of 100 lifetime spots remaining
          </p>
        </div>
      </section>

      {/* App sample */}
      <section className="bg-[#F4EEE0] py-20 px-6 border-b-2 border-[#1A1A1A]">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-12 md:gap-20 items-start">
          {/* Daily Brief card */}
          <div className="border-2 border-[#1A1A1A] bg-white">
            <div className="bg-[#1A1A1A] px-5 py-3 flex items-center justify-between">
              <p className="font-mono text-xs font-black text-[#F4EEE0] uppercase tracking-widest">
                Daily Brief
              </p>
              <p className="font-mono text-xs text-white/30">{today}</p>
            </div>
            <div className="p-5">
              <p className="font-mono text-[10px] font-black text-[#C0392B] uppercase tracking-widest mb-3">
                Focus today
              </p>
              <div>
                {[
                  {
                    score: "18.2",
                    title: "Fix memory leak in WebSocket handler",
                    source: "GitHub",
                  },
                  {
                    score: "14.5",
                    title: "Auth token refresh fails on mobile",
                    source: "GitHub",
                  },
                  {
                    score: "9.1",
                    title: "Write Q2 client recap",
                    source: "Todoist",
                  },
                ].map((item) => (
                  <div
                    key={item.score}
                    className="flex items-baseline gap-3 py-2.5 border-b border-[#1A1A1A]/10 last:border-0"
                  >
                    <span className="font-mono text-sm font-black text-[#C0392B] tabular-nums w-10 shrink-0">
                      {item.score}
                    </span>
                    <span className="text-sm font-medium text-[#1A1A1A] flex-1 leading-snug">
                      {item.title}
                    </span>
                    <span className="font-mono text-[10px] text-[#1A1A1A]/30 shrink-0">
                      {item.source}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t-2 border-[#1A1A1A] p-5 bg-[#F4EEE0]">
              <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest mb-2">
                Yesterday&apos;s standup
              </p>
              <p className="text-xs text-[#1A1A1A]/60 leading-relaxed">
                Merged the billing webhook handler and resolved the Stripe
                signature verification issue. Migration applied cleanly.
                Ready for review.
              </p>
            </div>
          </div>

          {/* Copy */}
          <div className="space-y-6 pt-2">
            <h2 className="text-3xl md:text-4xl font-black text-[#1A1A1A] leading-tight">
              Start every day knowing exactly what to work on.
            </h2>
            <p className="text-base text-[#1A1A1A]/60 leading-relaxed">
              Shipshow scores your open GitHub issues and Todoist tasks into a
              single priority list — then writes your standup, client update,
              or build-in-public post when you&apos;re done.
            </p>
            <div className="space-y-3 pt-2">
              {[
                "Connects to GitHub and Todoist",
                "AI-scored priority list every morning",
                "One-click recaps in 4 formats",
              ].map((f) => (
                <div key={f} className="flex items-center gap-3">
                  <span className="w-1.5 h-1.5 bg-[#C0392B] shrink-0 rounded-none" />
                  <span className="text-sm font-medium text-[#1A1A1A]">{f}</span>
                </div>
              ))}
            </div>
            <Link
              href="/auth/sign-up"
              className="inline-flex items-center gap-2 bg-[#C0392B] text-white font-black text-sm px-6 py-3 hover:opacity-90 transition-opacity"
            >
              Try it free →
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-[#F4EEE0] py-20 px-6 border-b-2 border-[#1A1A1A]">
        <div className="max-w-5xl mx-auto">
          <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest mb-10">
            How it works
          </p>
          <div className="grid md:grid-cols-3">
            {[
              {
                n: "01",
                title: "Connect your work",
                body: "Link GitHub repos and Todoist. Takes two minutes.",
              },
              {
                n: "02",
                title: "See what matters",
                body: "Shipshow scores everything and surfaces your top priorities daily.",
              },
              {
                n: "03",
                title: "Share what you shipped",
                body: "Pick a format — standup, client note, release summary. Done.",
              },
            ].map(({ n, title, body }, i) => (
              <div
                key={n}
                className={`py-4 ${i === 0 ? "md:pr-8" : i === 1 ? "md:px-8 md:border-x-2 border-[#1A1A1A]" : "md:pl-8"}`}
              >
                <p className="text-6xl md:text-7xl font-black text-[#C0392B] leading-none mb-4 font-mono">
                  {n}
                </p>
                <p className="text-lg font-black text-[#1A1A1A] mb-2">{title}</p>
                <p className="text-sm text-[#1A1A1A]/50 leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LTD band */}
      <section className="bg-[#1A1A1A] py-16 px-6">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <p className="text-4xl md:text-5xl font-black text-white leading-tight">
              Ship LTD — $59
            </p>
            <p className="text-white/50 mt-2">
              Pay once. All features. Forever.{" "}
              <span className="text-white/80">{spotsLeft} of 100 spots left.</span>
            </p>
          </div>
          <Link
            href="/auth/sign-up?next=/protected/settings"
            className="shrink-0 bg-[#F4EEE0] text-[#1A1A1A] font-black text-base px-8 py-4 hover:bg-white transition-colors whitespace-nowrap"
          >
            Get lifetime access →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#F4EEE0] border-t-2 border-[#1A1A1A] py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-mono font-black text-[#1A1A1A]">SHIPSHOW</p>
          <p className="text-sm text-[#1A1A1A]/40">
            Know what to ship. Show what you shipped.
          </p>
          <div className="flex items-center gap-6 text-sm font-semibold">
            <Link
              href="/pricing"
              className="text-[#1A1A1A]/50 hover:text-[#C0392B] transition-colors"
            >
              Pricing
            </Link>
            <Link
              href="/auth/login"
              className="text-[#1A1A1A]/50 hover:text-[#C0392B] transition-colors"
            >
              Log in
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

