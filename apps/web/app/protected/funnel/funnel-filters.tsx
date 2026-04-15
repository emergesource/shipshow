"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { Button } from "@/components/ui/button";

interface FunnelRepo {
  id: string;
  full_name: string;
}

interface FunnelFiltersProps {
  repos: FunnelRepo[];
  currentRepo: string;
  currentType: string;
}

export function FunnelFilters({ repos, currentRepo, currentType }: FunnelFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const createQueryString = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      }
      return params.toString();
    },
    [searchParams]
  );

  function setFilter(key: string, value: string) {
    router.push(`${pathname}?${createQueryString({ [key]: value })}`);
  }

  const typeOptions = [
    { label: "All", value: "" },
    { label: "Bugs", value: "bug" },
    { label: "Features", value: "feature" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Repo filter */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-muted-foreground font-mono">Repo:</span>
        <div className="flex gap-1">
          <Button
            size="sm"
            variant={!currentRepo ? "secondary" : "ghost"}
            className="h-7 text-xs"
            onClick={() => setFilter("repo", "")}
          >
            All
          </Button>
          {repos.map((repo) => (
            <Button
              key={repo.id}
              size="sm"
              variant={currentRepo === repo.id ? "secondary" : "ghost"}
              className="h-7 text-xs font-mono"
              onClick={() => setFilter("repo", repo.id)}
            >
              {repo.full_name.split("/")[1]}
            </Button>
          ))}
        </div>
      </div>

      {/* Type filter */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-muted-foreground font-mono">Type:</span>
        <div className="flex gap-1">
          {typeOptions.map((opt) => (
            <Button
              key={opt.value}
              size="sm"
              variant={currentType === opt.value ? "secondary" : "ghost"}
              className="h-7 text-xs"
              onClick={() => setFilter("type", opt.value)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
