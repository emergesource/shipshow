"use client";

import { NavLink } from "@/components/nav-link";
import { Crosshair, FileText, Settings } from "lucide-react";

export function MainNav() {
  return (
    <nav className="w-full border-b border-b-foreground/10 bg-accent/30">
      <div className="max-w-7xl mx-auto">
        <div className="hidden md:flex items-center gap-8 px-6 py-3">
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
