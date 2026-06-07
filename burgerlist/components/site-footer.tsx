import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t mt-16">
      <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="text-xl">🍔</span>
          <span className="font-medium">Burgerlist</span>
          <span>— Find your next great burger.</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/cities" className="hover:text-foreground transition-colors">Cities</Link>
          <Link href="/discover" className="hover:text-foreground transition-colors">Discover</Link>
          <Link href="/submit" className="hover:text-foreground transition-colors">Submit</Link>
          <Link href="/verify" className="hover:text-foreground transition-colors">Get Verified</Link>
        </div>
      </div>
    </footer>
  );
}
