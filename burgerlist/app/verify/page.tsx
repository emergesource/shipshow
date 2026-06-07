import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, Star, BarChart2, ImageIcon, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createVerificationCheckout } from "./actions";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Get Verified | Burgerlist",
  description: "Get the Verified badge for your restaurant. Priority placement, analytics, and more.",
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ restaurant?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { restaurant: restaurantId } = await searchParams;

  let restaurant = null;
  if (restaurantId && user) {
    const { data } = await supabase
      .from("restaurants")
      .select("id, name, is_verified")
      .eq("id", restaurantId)
      .eq("owner_id", user.id)
      .single();
    restaurant = data;
  }

  const perks = [
    { icon: Star, title: "Priority ranking", desc: "Your restaurant rises to the top of every city page." },
    { icon: ShieldCheck, title: "Verified badge", desc: "A prominent badge on every listing builds trust instantly." },
    { icon: ImageIcon, title: "Official photos", desc: "Upload your best shots to control how your burgers look." },
    { icon: BarChart2, title: "Analytics dashboard", desc: "See review trends, view counts, and what people love." },
    { icon: Zap, title: "Menu management", desc: "Add, edit, and remove burgers from your restaurant page." },
  ];

  return (
    <>
      <SiteHeader />
      <main className="max-w-4xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 mb-4">
            <ShieldCheck className="h-8 w-8 text-amber-500" />
          </div>
          <h1 className="text-4xl font-bold mb-3">Get Verified on Burgerlist</h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Stand out from the crowd. Verified restaurants earn more trust, more clicks, and more customers.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-12">
          {perks.map(({ icon: Icon, title, desc }) => (
            <Card key={title}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Icon className="h-4 w-4 text-amber-500" />
                  {title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-900/10 dark:border-amber-800 max-w-sm mx-auto">
          <CardContent className="pt-6 text-center">
            <p className="text-4xl font-bold mb-1">$29</p>
            <p className="text-muted-foreground mb-6">per month, cancel any time</p>
            {user ? (
              restaurant ? (
                restaurant.is_verified ? (
                  <div>
                    <p className="text-green-600 font-medium mb-2">Already verified!</p>
                    <Button asChild variant="outline">
                      <Link href="/dashboard/billing">Manage subscription</Link>
                    </Button>
                  </div>
                ) : (
                  <form action={createVerificationCheckout}>
                    <input type="hidden" name="restaurant_id" value={restaurant.id} />
                    <Button type="submit" className="w-full bg-amber-500 hover:bg-amber-600 text-white">
                      Get Verified — $29/mo
                    </Button>
                  </form>
                )
              ) : (
                <div>
                  <p className="text-sm text-muted-foreground mb-3">
                    You need to own a restaurant listing first.
                  </p>
                  <Button asChild className="w-full">
                    <Link href="/submit">Add your restaurant</Link>
                  </Button>
                </div>
              )
            ) : (
              <div>
                <p className="text-sm text-muted-foreground mb-3">Sign in to get started.</p>
                <Button asChild className="w-full bg-amber-500 hover:bg-amber-600 text-white">
                  <Link href="/auth/login?next=/verify">Sign in to verify</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}
