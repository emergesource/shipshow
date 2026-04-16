"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { NavLink } from "@/components/nav-link";
import { Menu, X, Crosshair, FileText, Settings } from "lucide-react";

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="md:hidden"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {isOpen && (
        <div className="absolute top-16 left-0 right-0 bg-background border-b border-foreground/10 md:hidden z-50">
          <nav className="flex flex-col p-4 space-y-1">
            <div className="p-2">
              <NavLink href="/protected" icon={Crosshair} onClick={() => setIsOpen(false)}>
                Focus
              </NavLink>
            </div>
            <div className="p-2">
              <NavLink href="/protected/recap" icon={FileText} onClick={() => setIsOpen(false)}>
                Recap
              </NavLink>
            </div>
            <div className="p-2">
              <NavLink href="/protected/settings" icon={Settings} onClick={() => setIsOpen(false)}>
                Settings
              </NavLink>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
