import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { VerifiedBadge } from "@/components/verified-badge";
import { StarRating } from "@/components/star-rating";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck, Star, MessageSquare, Utensils } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: restaurants } = await supabase
    .from("restaurants")
    .select("id, name, slug, is_verified, avg_rating, review_count, burger_count")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <>
      <SiteHeader />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground mb-8">Manage your restaurants and listings.</p>

        {restaurants && restaurants.length > 0 ? (
          <div className="space-y-6">
            {restaurants.map((r) => (
              <Card key={r.id}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-3">
                      <Link href={`/restaurants/${r.slug}`} className="hover:underline">{r.name}</Link>
                      {r.is_verified && <VerifiedBadge size="sm" />}
                    </div>
                    <div className="flex items-center gap-2">
                      {!r.is_verified && (
                        <Button asChild size="sm" variant="outline" className="text-amber-600 border-amber-300">
                          <Link href={`/verify?restaurant=${r.id}`}>
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Get Verified
                          </Link>
                        </Button>
                      )}
                      <Button asChild size="sm" variant="outline">
                        <Link href="/dashboard/menu">
                          <Utensils className="h-3.5 w-3.5" />
                          Manage menu
                        </Link>
                      </Button>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-6 text-sm">
                    <div className="flex items-center gap-1.5">
                      <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                      <span className="font-medium">{r.avg_rating > 0 ? r.avg_rating.toFixed(1) : "—"}</span>
                      <span className="text-muted-foreground">avg rating</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MessageSquare className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{r.review_count}</span>
                      <span className="text-muted-foreground">reviews</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Utensils className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{r.burger_count}</span>
                      <span className="text-muted-foreground">burgers</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border rounded-lg">
            <p className="text-muted-foreground mb-4">You haven&apos;t added any restaurants yet.</p>
            <Button asChild>
              <Link href="/submit">Add your restaurant</Link>
            </Button>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
