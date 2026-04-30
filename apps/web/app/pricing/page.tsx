import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { Check, X, ArrowRight } from "lucide-react";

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
              className="text-sm font-black text-[#C0392B]"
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
      <section className="bg-[#C0392B] py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-black text-white leading-[0.88] tracking-tight">
            Simple pricing.
          </h1>
          <p className="mt-5 text-white/70 text-base md:text-lg max-w-lg">
            Start free. One lifetime upgrade. No recurring fees.
          </p>
        </div>
      </section>

      {/* Pricing tiers */}
      <section className="bg-[#F4EEE0] py-20 px-6 border-b-2 border-[#1A1A1A]">
        <div className="max-w-4xl mx-auto">
          <div className="border-2 border-[#1A1A1A] overflow-hidden">
            <div className="grid md:grid-cols-2">
              {/* Free */}
              <div className="p-10 flex flex-col md:border-r-2 border-[#1A1A1A]">
                <p className="font-mono text-xs font-black text-[#1A1A1A]/30 uppercase tracking-widest mb-6">
                  Free
                </p>
                <p className="text-7xl font-black text-[#1A1A1A] leading-none">
                  $0
                </p>
                <p className="text-sm text-[#1A1A1A]/50 mt-3 mb-10">
                  Try it. No credit card.
                </p>
                <ul className="space-y-3 flex-1">
                  {[
                    "1 connected source",
                    "Top 3 Focus items",
                    "3 Recaps per month",
                    "3 AI enrichments per month",
                    "All 4 Recap formats",
                  ].map((f) => (
                    <li
                      key={f}
                      className="flex items-center gap-3 text-sm text-[#1A1A1A]"
                    >
                      <span className="w-1 h-1 bg-[#1A1A1A]/40 shrink-0" />
                      {f}
                    </li>
                  ))}
                  {["Full Focus list (20 items)", "Todoist integration"].map(
                    (f) => (
                      <li
                        key={f}
                        className="flex items-center gap-3 text-sm text-[#1A1A1A]/25"
                      >
                        <X className="h-3 w-3 shrink-0" />
                        {f}
                      </li>
                    )
                  )}
                </ul>
                <Link
                  href="/auth/sign-up"
                  className="mt-10 block bg-[#1A1A1A] text-[#F4EEE0] font-black text-center py-3 hover:bg-[#333] transition-colors"
                >
                  Start free →
                </Link>
              </div>

              {/* Ship LTD */}
              <div className="flex flex-col border-t-2 md:border-t-0 border-[#1A1A1A]">
                <div className="bg-[#C0392B] px-10 py-4 flex items-center justify-between">
                  <p className="font-mono text-xs font-black text-white uppercase tracking-widest">
                    Ship LTD
                  </p>
                  {soldOut ? (
                    <span className="font-mono text-xs font-bold text-white/50 uppercase">
                      Sold out
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-bold text-white/70">
                      {spotsLeft} of 100 left
                    </span>
                  )}
                </div>
                <div className="p-10 flex flex-col flex-1">
                  <p className="text-7xl font-black text-[#1A1A1A] leading-none">
                    $59
                  </p>
                  <p className="font-mono text-sm text-[#1A1A1A]/40 mt-3 mb-10">
                    one-time payment
                  </p>
                  <ul className="space-y-3 flex-1">
                    {[
                      "GitHub + Todoist (both sources)",
                      "Full Focus list — top 20 items",
                      "50 Recaps per month",
                      "50 AI enrichments per month",
                      "All 4 Recap formats",
                      "All features, forever",
                    ].map((f) => (
                      <li
                        key={f}
                        className="flex items-center gap-3 text-sm font-medium text-[#1A1A1A]"
                      >
                        <Check
                          className="h-3.5 w-3.5 text-[#C0392B] shrink-0"
                          strokeWidth={3}
                        />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {soldOut ? (
                    <div className="mt-10 bg-[#1A1A1A]/10 text-[#1A1A1A]/30 font-black text-center py-3 cursor-not-allowed">
                      Sold out
                    </div>
                  ) : (
                    <Link
                      href="/auth/sign-up?next=/protected/settings"
                      className="mt-10 block bg-[#C0392B] text-white font-black text-center py-3 hover:opacity-90 transition-opacity"
                    >
                      Get Ship LTD — $59 →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison table */}
      <section className="bg-[#F4EEE0] py-20 px-6 border-b-2 border-[#1A1A1A]">
        <div className="max-w-3xl mx-auto">
          <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest mb-8">
            Compare plans
          </p>
          <div className="border-2 border-[#1A1A1A]">
            <div className="grid grid-cols-3 border-b-2 border-[#1A1A1A]">
              <div className="px-6 py-3 border-r-2 border-[#1A1A1A]">
                <p className="font-mono text-xs font-black text-[#1A1A1A]/30 uppercase tracking-widest">
                  Feature
                </p>
              </div>
              <div className="px-6 py-3 border-r-2 border-[#1A1A1A] text-center">
                <p className="font-mono text-xs font-black text-[#1A1A1A]/50 uppercase tracking-widest">
                  Free
                </p>
              </div>
              <div className="px-6 py-3 text-center bg-[#C0392B]/5">
                <p className="font-mono text-xs font-black text-[#C0392B] uppercase tracking-widest">
                  Ship LTD
                </p>
              </div>
            </div>
            {[
              { label: "Connected sources", free: "1", ltd: "All" },
              { label: "Focus list items", free: "3", ltd: "20" },
              { label: "Recaps / month", free: "3", ltd: "50" },
              { label: "AI enrichments / month", free: "3", ltd: "50" },
              { label: "Recap formats", free: "4", ltd: "4" },
              { label: "GitHub integration", free: true, ltd: true },
              { label: "Todoist integration", free: false, ltd: true },
              { label: "Price", free: "$0", ltd: "$59 once" },
            ].map(({ label, free, ltd }) => (
              <div
                key={label}
                className="grid grid-cols-3 border-b border-[#1A1A1A]/10 last:border-0"
              >
                <div className="px-6 py-4 border-r-2 border-[#1A1A1A]">
                  <p className="text-sm text-[#1A1A1A]/60">{label}</p>
                </div>
                <div className="px-6 py-4 border-r-2 border-[#1A1A1A] text-center">
                  {typeof free === "boolean" ? (
                    free ? (
                      <Check className="h-4 w-4 mx-auto text-[#1A1A1A]/40" />
                    ) : (
                      <X className="h-4 w-4 mx-auto text-[#1A1A1A]/15" />
                    )
                  ) : (
                    <span className="font-mono text-sm text-[#1A1A1A]">
                      {free}
                    </span>
                  )}
                </div>
                <div className="px-6 py-4 text-center bg-[#C0392B]/5">
                  {typeof ltd === "boolean" ? (
                    ltd ? (
                      <Check
                        className="h-4 w-4 mx-auto text-[#C0392B]"
                        strokeWidth={3}
                      />
                    ) : (
                      <X className="h-4 w-4 mx-auto text-[#1A1A1A]/15" />
                    )
                  ) : (
                    <span className="font-mono text-sm font-bold text-[#1A1A1A]">
                      {ltd}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-[#F4EEE0] py-20 px-6 border-b-2 border-[#1A1A1A]">
        <div className="max-w-3xl mx-auto">
          <p className="font-mono text-[10px] font-black text-[#1A1A1A]/30 uppercase tracking-widest mb-8">
            Questions
          </p>
          <div className="border-t-2 border-[#1A1A1A]">
            {[
              {
                q: "What does the lifetime deal include?",
                a: "Pay once, use forever. Includes all features available at time of purchase. Future premium features may be separate.",
              },
              {
                q: "Why only 100 spots?",
                a: "This is a launch offer. We're limiting spots to keep early adopters close and ensure we can support everyone well.",
              },
              {
                q: "What counts as a recap?",
                a: "Each generated recap — standup, client update, release summary, etc. — counts as one. The counter resets monthly.",
              },
            ].map(({ q, a }) => (
              <div key={q} className="py-6 border-b-2 border-[#1A1A1A]">
                <p className="font-black text-[#1A1A1A] mb-2">{q}</p>
                <p className="text-sm text-[#1A1A1A]/60 leading-relaxed">{a}</p>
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
              {!soldOut && (
                <span className="text-white/80">
                  {spotsLeft} of 100 spots left.
                </span>
              )}
            </p>
          </div>
          {soldOut ? (
            <div className="shrink-0 bg-[#F4EEE0]/20 text-white/40 font-black text-base px-8 py-4 cursor-not-allowed">
              Sold out
            </div>
          ) : (
            <Link
              href="/auth/sign-up?next=/protected/settings"
              className="shrink-0 bg-[#F4EEE0] text-[#1A1A1A] font-black text-base px-8 py-4 hover:bg-white transition-colors whitespace-nowrap"
            >
              Get lifetime access →
            </Link>
          )}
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
              href="/"
              className="text-[#1A1A1A]/50 hover:text-[#C0392B] transition-colors"
            >
              Home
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
