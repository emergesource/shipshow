import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check, Rocket, Zap, X } from "lucide-react";
import Link from "next/link";

export default function PricingPage() {
  return (
    <main className="min-h-screen flex flex-col">
      <nav className="w-full border-b border-b-foreground/10">
        <div className="max-w-6xl mx-auto flex justify-between items-center p-4 px-6">
          <Link href="/" className="font-mono font-semibold text-xl flex items-center gap-2">
            <Rocket className="h-6 w-6" />
            <span>SHIPSHOW</span>
          </Link>
          <div className="flex items-center gap-6">
            <Link href="/pricing" className="font-mono text-sm font-medium">
              Pricing
            </Link>
            <ThemeSwitcher />
            <Link href="/auth/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/auth/sign-up">
              <Button size="sm">
                Sign up
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <div className="flex-1 px-6 py-16">
        <div className="max-w-6xl mx-auto space-y-12">
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="font-mono text-4xl md:text-6xl font-bold">
              Simple, honest pricing
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Start free. Upgrade when you're ready to ship more.
            </p>
          </div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {/* Free Tier */}
            <Card className="p-8 flex flex-col border-2">
              <div className="space-y-6 flex-1">
                <div className="space-y-3">
                  <h3 className="font-mono text-2xl font-bold">Free</h3>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-5xl font-bold">$0</span>
                    <span className="text-muted-foreground">/month</span>
                  </div>
                  <p className="text-muted-foreground">
                    Perfect for trying out Shipshow
                  </p>
                </div>

                <div className="space-y-4 pt-6">
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span className="text-sm">5 summaries per month</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Unlimited projects</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span className="text-sm">GitHub integration</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Todoist integration</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Multiple audiences</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span className="text-sm">All output channels</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <X className="h-5 w-5 text-muted-foreground/40 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-muted-foreground/60">Limited to 5 summaries</span>
                  </div>
                </div>
              </div>

              <Link href="/auth/sign-up" className="mt-8">
                <Button variant="outline" size="lg" className="w-full">
                  Start for free
                </Button>
              </Link>
            </Card>

            {/* Individual Tier - Make it stand out */}
            <Card className="p-8 flex flex-col border-2 border-primary relative overflow-hidden shadow-lg">
              {/* Popular badge */}
              <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs font-mono font-semibold px-4 py-1.5">
                MOST POPULAR
              </div>

              <div className="space-y-6 flex-1">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <h3 className="font-mono text-2xl font-bold">Individual</h3>
                    <Zap className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-5xl font-bold">$12</span>
                    <span className="text-muted-foreground">/month</span>
                  </div>
                  <p className="text-muted-foreground">
                    For developers who ship consistently
                  </p>
                </div>

                <div className="space-y-4 pt-6">
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span className="text-sm font-medium">30 summaries per month</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span className="text-sm">Unlimited projects</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span className="text-sm">GitHub integration</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span className="text-sm">Todoist integration</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span className="text-sm">Multiple audiences</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span className="text-sm">All output channels</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span className="text-sm font-medium">6x more summaries</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span className="text-sm font-medium">Perfect for weekly updates</span>
                  </div>
                </div>
              </div>

              <Link href="/auth/sign-up" className="mt-8">
                <Button size="lg" className="w-full gap-2">
                  <Zap className="h-4 w-4" />
                  Get started
                </Button>
              </Link>
            </Card>
          </div>

          {/* Feature Comparison */}
          <div className="space-y-8 pt-12">
            <h2 className="font-mono text-3xl font-bold text-center">
              Compare plans
            </h2>

            <div className="max-w-4xl mx-auto">
              <div className="grid grid-cols-3 gap-4 border-b pb-4 mb-4">
                <div className="font-mono font-semibold">Feature</div>
                <div className="font-mono font-semibold text-center">Free</div>
                <div className="font-mono font-semibold text-center">Individual</div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4 items-center py-3 border-b">
                  <div className="text-sm">Summaries per month</div>
                  <div className="text-center font-mono">5</div>
                  <div className="text-center font-mono font-semibold">30</div>
                </div>

                <div className="grid grid-cols-3 gap-4 items-center py-3 border-b">
                  <div className="text-sm">Projects</div>
                  <div className="text-center">
                    <Check className="h-5 w-5 mx-auto text-muted-foreground" />
                  </div>
                  <div className="text-center">
                    <Check className="h-5 w-5 mx-auto text-primary" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 items-center py-3 border-b">
                  <div className="text-sm">GitHub integration</div>
                  <div className="text-center">
                    <Check className="h-5 w-5 mx-auto text-muted-foreground" />
                  </div>
                  <div className="text-center">
                    <Check className="h-5 w-5 mx-auto text-primary" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 items-center py-3 border-b">
                  <div className="text-sm">Todoist integration</div>
                  <div className="text-center">
                    <Check className="h-5 w-5 mx-auto text-muted-foreground" />
                  </div>
                  <div className="text-center">
                    <Check className="h-5 w-5 mx-auto text-primary" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 items-center py-3 border-b">
                  <div className="text-sm">Custom audiences</div>
                  <div className="text-center">
                    <Check className="h-5 w-5 mx-auto text-muted-foreground" />
                  </div>
                  <div className="text-center">
                    <Check className="h-5 w-5 mx-auto text-primary" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 items-center py-3 border-b">
                  <div className="text-sm">Output channels (Email, LinkedIn, Twitter)</div>
                  <div className="text-center">
                    <Check className="h-5 w-5 mx-auto text-muted-foreground" />
                  </div>
                  <div className="text-center">
                    <Check className="h-5 w-5 mx-auto text-primary" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 items-center py-3">
                  <div className="text-sm">Best for</div>
                  <div className="text-center text-xs text-muted-foreground">Trying it out</div>
                  <div className="text-center text-xs font-medium">Regular shipping</div>
                </div>
              </div>
            </div>
          </div>

          {/* FAQ Section */}
          <div className="space-y-8 pt-12">
            <h2 className="font-mono text-3xl font-bold text-center">
              Common questions
            </h2>

            <div className="max-w-3xl mx-auto space-y-6">
              <Card className="p-6">
                <h3 className="font-mono font-semibold mb-2">Can I cancel anytime?</h3>
                <p className="text-sm text-muted-foreground">
                  Yes. Cancel anytime from your billing page. You'll keep access until your current period ends.
                </p>
              </Card>

              <Card className="p-6">
                <h3 className="font-mono font-semibold mb-2">What counts as a summary?</h3>
                <p className="text-sm text-muted-foreground">
                  Each time you generate a summary from your notes and commits, that counts as one summary. Your limit resets monthly (free) or on your billing cycle (paid).
                </p>
              </Card>

              <Card className="p-6">
                <h3 className="font-mono font-semibold mb-2">Can I upgrade from free?</h3>
                <p className="text-sm text-muted-foreground">
                  Absolutely. Upgrade anytime from your billing page. All your projects and data carry over.
                </p>
              </Card>

              <Card className="p-6">
                <h3 className="font-mono font-semibold mb-2">What if I need more than 30 summaries?</h3>
                <p className="text-sm text-muted-foreground">
                  30 summaries is enough for weekly updates across multiple projects. If you need more, reach out - we're building team plans.
                </p>
              </Card>
            </div>
          </div>

          {/* Final CTA */}
          <div className="text-center space-y-6 py-12">
            <h2 className="font-mono text-3xl md:text-4xl font-bold">
              Ready to ship more?
            </h2>
            <p className="text-xl text-muted-foreground">
              Start free, upgrade when you need more summaries.
            </p>
            <Link href="/auth/sign-up">
              <Button size="lg" className="text-lg px-10 h-14">
                Start for free
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <footer className="w-full border-t py-8">
        <div className="max-w-6xl mx-auto px-6 text-center text-sm text-muted-foreground">
          <p className="font-mono">&copy; 2026 <a className="underline" href="https://emergesource.com" target="_blank" rel="noopener noreferrer">emergesource</a> • Showcase your work. Get noticed. Get paid.</p>
        </div>
      </footer>
    </main>
  );
}
