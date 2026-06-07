import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VerifiedBadge } from "@/components/verified-badge";
import { createPortalSession } from "./actions";

export default async function BillingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: verifications } = await supabase
    .from("restaurant_verifications")
    .select("id, restaurant_id, subscription_status, subscription_current_period_end, restaurant:restaurants(name, slug)")
    .eq("owner_id", user.id);

  return (
    <>
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Billing</h1>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">← Dashboard</Link>
          </Button>
        </div>

        {verifications && verifications.length > 0 ? (
          <div className="space-y-4">
            {verifications.map((v) => {
              const restaurant = Array.isArray(v.restaurant) ? v.restaurant[0] : v.restaurant;
              const isActive = v.subscription_status === "active";
              const periodEnd = v.subscription_current_period_end
                ? new Date(v.subscription_current_period_end).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
                : null;

              return (
                <Card key={v.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        {restaurant?.name}
                        {isActive && <VerifiedBadge size="sm" />}
                      </div>
                      <Badge variant={isActive ? "default" : "secondary"} className={isActive ? "bg-green-600" : ""}>
                        {v.subscription_status}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {periodEnd && (
                      <p className="text-sm text-muted-foreground">
                        {isActive ? "Renews" : "Expires"} {periodEnd}
                      </p>
                    )}
                    <form action={createPortalSession}>
                      <input type="hidden" name="restaurant_id" value={v.restaurant_id} />
                      <Button type="submit" variant="outline" size="sm">
                        Manage subscription
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 border rounded-lg">
            <p className="text-muted-foreground mb-4">No active subscriptions.</p>
            <Button asChild className="bg-amber-500 hover:bg-amber-600 text-white">
              <Link href="/verify">Get Verified — $29/mo</Link>
            </Button>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
