"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function submitRestaurant(formData: FormData): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const name = formData.get("name") as string;
  const cityId = formData.get("city_id") as string;
  const address = formData.get("address") as string;
  const phone = formData.get("phone") as string;
  const website = formData.get("website") as string;

  if (!name || !cityId) return { error: "Name and city are required." };

  const slug = slugify(name);

  const { error } = await supabase.from("restaurants").insert({
    name,
    slug,
    city_id: cityId,
    address: address || null,
    phone: phone || null,
    website: website || null,
    created_by: user.id,
    owner_id: user.id,
  });

  if (error) {
    if (error.code === "23505") return { error: "A restaurant with that name already exists." };
    return { error: error.message };
  }

  revalidatePath("/cities");
  redirect(`/restaurants/${slug}`);
}

export async function submitBurger(formData: FormData): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const restaurantId = formData.get("restaurant_id") as string;
  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const priceStr = formData.get("price") as string;
  const isSecret = formData.get("is_secret_menu") === "on";

  if (!restaurantId || !name) return { error: "Restaurant and burger name are required." };

  const slug = slugify(name);
  const price_cents = priceStr ? Math.round(parseFloat(priceStr) * 100) : null;

  const { data: burger, error } = await supabase.from("burgers").insert({
    restaurant_id: restaurantId,
    name,
    slug,
    description: description || null,
    price_cents,
    is_secret_menu: isSecret,
    created_by: user.id,
  }).select("slug, restaurant:restaurants(slug)").single();

  if (error) {
    if (error.code === "23505") return { error: "A burger with that name already exists at this restaurant." };
    return { error: error.message };
  }

  const restaurantSlug = Array.isArray(burger.restaurant) ? burger.restaurant[0]?.slug : (burger.restaurant as { slug: string } | null)?.slug;
  revalidatePath("/");
  redirect(`/burgers/${restaurantSlug}/${burger.slug}`);
}
