import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <>
      <SiteHeader />
      <main className="max-w-sm mx-auto px-4 py-20 text-center">
        <p className="text-4xl mb-4">⚠️</p>
        <h1 className="text-2xl font-bold mb-3">Authentication error</h1>
        {error && <p className="text-muted-foreground mb-6 text-sm">{error}</p>}
        <Button asChild>
          <Link href="/auth/login">Back to sign in</Link>
        </Button>
      </main>
    </>
  );
}
