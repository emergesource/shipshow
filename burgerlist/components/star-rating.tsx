"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  max?: number;
  interactive?: boolean;
  onChange?: (rating: number) => void;
  className?: string;
  size?: "sm" | "default" | "lg";
}

export function StarRating({
  rating,
  max = 5,
  interactive = false,
  onChange,
  className,
  size = "default",
}: StarRatingProps) {
  const sizeClass = size === "sm" ? "h-3 w-3" : size === "lg" ? "h-6 w-6" : "h-4 w-4";

  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {Array.from({ length: max }).map((_, i) => {
        const filled = i < Math.round(rating);
        return (
          <button
            key={i}
            type={interactive ? "button" : undefined}
            onClick={interactive && onChange ? () => onChange(i + 1) : undefined}
            className={cn(
              "transition-colors",
              interactive ? "cursor-pointer hover:scale-110" : "cursor-default",
              filled ? "text-amber-400" : "text-muted-foreground/30",
            )}
            tabIndex={interactive ? 0 : -1}
          >
            <Star className={cn(sizeClass, filled && "fill-current")} />
          </button>
        );
      })}
    </div>
  );
}
