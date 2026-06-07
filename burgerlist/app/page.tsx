import Link from "next/link";
import { MapPin, Star, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CityCard } from "@/components/city-card";
import { BurgerCard } from "@/components/burger-card";
import { Button } from "@/components/ui/button";

export const revalidate = 3600;

export default async function HomePage() {
  const supabase = await createClient();

  const [{ data: cities }, { data: topBurgers }] = await Promise.all([
    supabase
      .from("cities")
      .select("id, name, slug, state, country, burger_count")
      .order("burger_count", { ascending: false })
      .limit(8),
    supabase
      .from("burgers")
      .select("id, name, slug, description, price_cents, avg_rating, review_count, is_secret_menu, restaurant:restaurants!inner(name, slug)")
      .gte("review_count", 1)
      .order("avg_rating", { ascending: false })
      .limit(12),
  ]);

  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="bg-gradient-to-b from-amber-50 to-background dark:from-amber-950/20 dark:to-background py-20 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-5xl mb-4">🍔</p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
              Find the best burger near you
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
              Real ratings from real people. Secret tips, photos, and menus — for every great burger in every great city.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg" className="bg-amber-500 hover:bg-amber-600 text-white">
                <Link href="/discover">
                  <MapPin className="h-4 w-4" />
                  Find near me
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/cities">Browse all cities</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Top Cities */}
        {cities && cities.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 py-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-amber-500" />
                Top burger cities
              </h2>
              <Link href="/cities" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                View all →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {cities.map((city) => (
                <CityCard key={city.id} city={city} />
              ))}
            </div>
          </section>
        )}

        {/* Top Burgers */}
        {topBurgers && topBurgers.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 py-12 border-t">
            <div className="flex items-center gap-2 mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
                Highest rated burgers
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {topBurgers.map((burger) => (
                <BurgerCard
                  key={burger.id}
                  burger={{
                    ...burger,
                    restaurant: Array.isArray(burger.restaurant) ? burger.restaurant[0] : burger.restaurant,
                  }}
                />
              ))}
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="bg-amber-500 dark:bg-amber-600 py-16 px-4 mt-8">
          <div className="max-w-2xl mx-auto text-center text-white">
            <h2 className="text-3xl font-bold mb-3">Know a great burger?</h2>
            <p className="text-amber-100 mb-6">
              Help others find it. Add the restaurant, rate the burger, share your tips.
            </p>
            <Button asChild size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-amber-600">
              <Link href="/submit">Add a burger</Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
