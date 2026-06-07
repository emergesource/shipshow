import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";

export default function VerifySuccessPage() {
  return (
    <>
      <SiteHeader />
      <main className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 mb-6">
          <CheckCircle2 className="h-8 w-8 text-green-600" />
        </div>
        <h1 className="text-3xl font-bold mb-3">You&apos;re Verified!</h1>
        <p className="text-muted-foreground mb-8">
          Your restaurant now has the Verified badge. It may take a moment for the badge to appear as your subscription activates.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild>
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/billing">Manage subscription</Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
