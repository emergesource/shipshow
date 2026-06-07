import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export default function SignUpSuccessPage() {
  return (
    <>
      <SiteHeader />
      <main className="max-w-sm mx-auto px-4 py-20 text-center">
        <p className="text-4xl mb-4">📧</p>
        <h1 className="text-2xl font-bold mb-3">Check your email</h1>
        <p className="text-muted-foreground mb-6">
          We sent you a confirmation link. Click it to activate your account.
        </p>
        <Button asChild variant="outline">
          <Link href="/">Back to Burgerlist</Link>
        </Button>
      </main>
    </>
  );
}
