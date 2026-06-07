"use client";

import { useState, useTransition } from "react";
import { ThumbsUp, Lightbulb } from "lucide-react";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Button } from "./ui/button";
import { StarRating } from "./star-rating";
import { cn } from "@/lib/utils";

interface ReviewCardProps {
  review: {
    id: string;
    rating: number;
    body?: string | null;
    secret_tip?: string | null;
    helpful_count: number;
    created_at: string;
    user_email?: string;
  };
  currentUserId?: string;
  reviewUserId: string;
  onVote?: (reviewId: string) => Promise<void>;
  hasVoted?: boolean;
}

export function ReviewCard({ review, currentUserId, reviewUserId, onVote, hasVoted }: ReviewCardProps) {
  const [pending, startTransition] = useTransition();
  const [voted, setVoted] = useState(hasVoted ?? false);
  const [helpfulCount, setHelpfulCount] = useState(review.helpful_count);

  const initials = review.user_email
    ? review.user_email.slice(0, 2).toUpperCase()
    : "?";

  const handleVote = () => {
    if (!onVote || !currentUserId || currentUserId === reviewUserId) return;
    startTransition(async () => {
      await onVote(review.id);
      setVoted(true);
      setHelpfulCount((c) => c + 1);
    });
  };

  return (
    <div className="flex gap-3 py-4">
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className="text-xs bg-amber-100 text-amber-700">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <StarRating rating={review.rating} size="sm" />
          <span className="text-xs text-muted-foreground">
            {new Date(review.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </span>
        </div>
        {review.body && <p className="text-sm mb-2">{review.body}</p>}
        {review.secret_tip && (
          <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-md p-3 mb-2">
            <Lightbulb className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-0.5">Secret tip</p>
              <p className="text-sm text-amber-900 dark:text-amber-200">{review.secret_tip}</p>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          className={cn("h-7 px-2 text-xs gap-1", voted && "text-amber-600")}
          onClick={handleVote}
          disabled={pending || voted || !onVote || currentUserId === reviewUserId}
        >
          <ThumbsUp className="h-3 w-3" />
          Helpful {helpfulCount > 0 && `(${helpfulCount})`}
        </Button>
      </div>
    </div>
  );
}
