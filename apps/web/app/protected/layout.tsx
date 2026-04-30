import { AuthButton } from "@/components/auth-button";
import { MobileNav } from "@/components/mobile-nav";
import { MainNav } from "@/components/main-nav";
import Link from "next/link";
import { Suspense } from "react";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen flex flex-col bg-[#F4EEE0]">
      {/* Top Bar */}
      <div className="w-full border-b-2 border-[#1A1A1A] bg-[#F4EEE0]">
        <div className="max-w-7xl mx-auto flex justify-between items-center py-3 px-6">
          <div className="flex items-center gap-4">
            <Link href="/protected" className="font-mono text-lg font-black text-[#1A1A1A] hover:text-[#C0392B] transition-colors">
              SHIPSHOW
            </Link>
            <MobileNav />
          </div>
          <div className="flex items-center gap-4">
            <Suspense>
              <AuthButton />
            </Suspense>
          </div>
        </div>
      </div>

      {/* Navigation Bar */}
      <MainNav />

      <div className="flex-1 w-full">
        <div className="max-w-7xl mx-auto p-6">
          {children}
        </div>
      </div>

      <footer className="w-full border-t-2 border-[#1A1A1A]/10 py-6 bg-[#F4EEE0]">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="font-mono text-xs text-[#1A1A1A]/30">&copy; 2026 SHIPSHOW</p>
        </div>
      </footer>
    </main>
  );
}
