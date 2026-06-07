"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function submitReview(data: {
  burgerId: string;
  rating: number;
  body: string;
  secretTip: string;
  restaurantSlug: string;
  burgerSlug: string;
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { error: "You must be signed in to leave a review." };

  const { error } = await supabase.from("burger_reviews").insert({
    burger_id: data.burgerId,
    user_id: user.id,
    rating: data.rating,
    body: data.body || null,
    secret_tip: data.secretTip || null,
  });

  if (error) {
    if (error.code === "23505") return { error: "You have already reviewed this burger." };
    return { error: error.message };
  }

  revalidatePath(`/burgers/${data.restaurantSlug}/${data.burgerSlug}`);
  return {};
}

export async function voteHelpful(reviewId: string, restaurantSlug: string, burgerSlug: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { error: "Sign in to vote." };

  const { error } = await supabase.from("review_votes").insert({
    review_id: reviewId,
    user_id: user.id,
  });

  if (error) return { error: error.message };

  revalidatePath(`/burgers/${restaurantSlug}/${burgerSlug}`);
  return {};
}
