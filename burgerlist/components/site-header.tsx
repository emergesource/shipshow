import Link from "next/link";
import { MapPin } from "lucide-react";
import { AuthButton } from "./auth-button";
import { ThemeSwitcher } from "./theme-switcher";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="max-w-6xl mx-auto px-4 flex h-14 items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-1.5 font-bold text-lg">
            <span className="text-2xl">🍔</span>
            <span>Burgerlist</span>
          </Link>
          <nav className="hidden md:flex items-center gap-4 text-sm">
            <Link href="/cities" className="text-muted-foreground hover:text-foreground transition-colors">
              Cities
            </Link>
            <Link href="/discover" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              Near me
            </Link>
            <Link href="/submit" className="text-muted-foreground hover:text-foreground transition-colors">
              Add a burger
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <ThemeSwitcher />
          <AuthButton />
        </div>
      </div>
    </header>
  );
}
