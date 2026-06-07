"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function slugify(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
}

export async function createBurger(formData: FormData): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const restaurantId = formData.get("restaurant_id") as string;
  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const priceStr = formData.get("price") as string;
  const isSecret = formData.get("is_secret_menu") === "on";

  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("id")
    .eq("id", restaurantId)
    .eq("owner_id", user.id)
    .single();

  if (!restaurant) return { error: "Restaurant not found or you don't own it." };

  const { error } = await supabase.from("burgers").insert({
    restaurant_id: restaurantId,
    name,
    slug: slugify(name),
    description: description || null,
    price_cents: priceStr ? Math.round(parseFloat(priceStr) * 100) : null,
    is_secret_menu: isSecret,
    created_by: user.id,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/menu");
  return {};
}

export async function deleteBurger(burgerId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated." };

  const { error } = await supabase
    .from("burgers")
    .delete()
    .eq("id", burgerId)
    .in("restaurant_id", supabase.from("restaurants").select("id").eq("owner_id", user.id) as unknown as string[]);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/menu");
  return {};
}
