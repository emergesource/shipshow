"use client";

import { NavLink } from "@/components/nav-link";
import { Crosshair, FileText, Settings } from "lucide-react";

export function MainNav() {
  return (
    <nav className="w-full border-b-2 border-[#1A1A1A] bg-[#F4EEE0]">
      <div className="max-w-7xl mx-auto">
        <div className="hidden md:flex items-center gap-0 px-6">
          <NavLink href="/protected" icon={Crosshair}>
            Focus
          </NavLink>
          <NavLink href="/protected/recap" icon={FileText}>
            Recap
          </NavLink>
          <NavLink href="/protected/settings" icon={Settings}>
            Settings
          </NavLink>
        </div>
      </div>
    </nav>
  );
}
