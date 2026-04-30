"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavLinkProps {
  href: string;
  icon: LucideIcon;
  children: React.ReactNode;
  onClick?: () => void;
}

export function NavLink({ href, icon: Icon, children, onClick }: NavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== "/protected" && pathname.startsWith(href));

  return (
    <Link
      href={href}
      className={cn(
        "font-mono text-sm font-black py-3 px-4 border-b-2 transition-colors inline-flex items-center gap-2",
        isActive
          ? "text-[#C0392B] border-[#C0392B]"
          : "text-[#1A1A1A]/40 border-transparent hover:text-[#1A1A1A] hover:border-[#1A1A1A]/20"
      )}
      onClick={onClick}
    >
      {children}
    </Link>
  );
}
