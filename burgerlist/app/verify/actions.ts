"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createVerificationCheckout(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const restaurantId = formData.get("restaurant_id") as string;
  if (!restaurantId) redirect("/verify");

  const { data: { session } } = await supabase.auth.getSession();
  const accessToken = session?.access_token;

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/stripe-burger-checkout`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ restaurant_id: restaurantId }),
    },
  );

  if (!response.ok) {
    redirect("/verify?error=checkout_failed");
  }

  const { url } = await response.json();
  redirect(url);
}
