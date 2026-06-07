import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") as string, {
  apiVersion: "2024-04-10",
});

const VERIFIED_PRICE_ID = Deno.env.get("BURGER_VERIFIED_PRICE_ID") as string;
const APP_URL = Deno.env.get("APP_BURGERS_URL") ?? "http://localhost:3000";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, content-type",
      },
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") as string,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") as string,
    );

    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    const { restaurant_id } = await req.json();

    const { data: restaurant } = await supabase
      .from("restaurants")
      .select("id, name")
      .eq("id", restaurant_id)
      .eq("owner_id", user.id)
      .single();

    if (!restaurant) {
      return new Response(JSON.stringify({ error: "Restaurant not found" }), { status: 404 });
    }

    // Get or create Stripe customer
    const { data: existing } = await supabase
      .from("restaurant_verifications")
      .select("stripe_customer_id")
      .eq("restaurant_id", restaurant_id)
      .single();

    let customerId = existing?.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { supabase_user_id: user.id, restaurant_id },
      });
      customerId = customer.id;

      await supabase.from("restaurant_verifications").upsert({
        restaurant_id,
        owner_id: user.id,
        stripe_customer_id: customerId,
        subscription_status: "inactive",
      });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: VERIFIED_PRICE_ID, quantity: 1 }],
      success_url: `${APP_URL}/verify/success?restaurant_id=${restaurant_id}`,
      cancel_url: `${APP_URL}/verify?restaurant=${restaurant_id}`,
      metadata: { supabase_user_id: user.id, restaurant_id },
    });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "Internal error" }), { status: 500 });
  }
});
