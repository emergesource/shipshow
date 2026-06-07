import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") as string, {
  apiVersion: "2024-04-10",
});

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

    const { data: verification } = await supabase
      .from("restaurant_verifications")
      .select("stripe_customer_id")
      .eq("restaurant_id", restaurant_id)
      .eq("owner_id", user.id)
      .single();

    if (!verification?.stripe_customer_id) {
      return new Response(JSON.stringify({ error: "No subscription found" }), { status: 404 });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: verification.stripe_customer_id,
      return_url: `${APP_URL}/dashboard/billing`,
    });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "Internal error" }), { status: 500 });
  }
});
