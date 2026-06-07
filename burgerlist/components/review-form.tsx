"use client";

import { useState, useTransition } from "react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { StarRating } from "./star-rating";

interface ReviewFormProps {
  burgerId: string;
  onSubmit: (data: { burgerId: string; rating: number; body: string; secretTip: string }) => Promise<{ error?: string }>;
  onSuccess?: () => void;
}

export function ReviewForm({ burgerId, onSubmit, onSuccess }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [secretTip, setSecretTip] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      setError("Please select a rating.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await onSubmit({ burgerId, rating, body, secretTip });
      if (result.error) {
        setError(result.error);
      } else {
        setBody("");
        setSecretTip("");
        setRating(0);
        onSuccess?.();
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label className="mb-2 block">Your rating</Label>
        <StarRating rating={rating} interactive onChange={setRating} size="lg" />
      </div>
      <div>
        <Label htmlFor="body">Review</Label>
        <Textarea
          id="body"
          placeholder="What made this burger stand out? How was the patty, bun, toppings?"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="mt-1"
          rows={3}
        />
      </div>
      <div>
        <Label htmlFor="tip" className="flex items-center gap-1.5">
          Secret tip
          <span className="text-xs font-normal text-muted-foreground">(optional — insider knowledge only you know)</span>
        </Label>
        <Textarea
          id="tip"
          placeholder="e.g. Ask for the animal sauce, order it medium-rare, come at opening..."
          value={secretTip}
          onChange={(e) => setSecretTip(e.target.value)}
          className="mt-1"
          rows={2}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={pending || rating === 0} className="w-full sm:w-auto">
        {pending ? "Submitting…" : "Submit review"}
      </Button>
    </form>
  );
}
