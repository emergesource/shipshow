import { notFound } from "next/navigation";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { RestaurantCard } from "@/components/restaurant-card";
import { BurgerCard } from "@/components/burger-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Metadata } from "next";

export const revalidate = 3600;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: city } = await supabase.from("cities").select("name, state, country").eq("slug", slug).single();
  if (!city) return {};
  const location = city.state ? `${city.name}, ${city.state}` : `${city.name}, ${city.country}`;
  return {
    title: `Best Burgers in ${location} | Burgerlist`,
    description: `Discover the top-rated hamburgers in ${location}. Real reviews, photos, and secret tips.`,
  };
}

export default async function CityPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: city } = await supabase
    .from("cities")
    .select("id, name, slug, state, country, burger_count")
    .eq("slug", slug)
    .single();

  if (!city) notFound();

  const [{ data: restaurants }, { data: topBurgers }] = await Promise.all([
    supabase
      .from("restaurants")
      .select("id, name, slug, address, avg_rating, review_count, burger_count, is_verified")
      .eq("city_id", city.id)
      .order("is_verified", { ascending: false })
      .order("avg_rating", { ascending: false }),
    supabase
      .from("burgers")
      .select("id, name, slug, description, price_cents, avg_rating, review_count, is_secret_menu, restaurant:restaurants!inner(name, slug, city_id)")
      .eq("restaurants.city_id", city.id)
      .order("avg_rating", { ascending: false })
      .limit(20),
  ]);

  const location = city.state ? `${city.name}, ${city.state}` : `${city.name}, ${city.country}`;

  return (
    <>
      <SiteHeader />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <Link href="/cities" className="hover:text-foreground">Cities</Link>
            <span>/</span>
            <span>{city.name}</span>
          </div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <MapPin className="h-6 w-6 text-amber-500" />
            Best burgers in {location}
          </h1>
          <p className="text-muted-foreground mt-1">
            {city.burger_count} burger{city.burger_count !== 1 ? "s" : ""} tracked across {restaurants?.length ?? 0} restaurants
          </p>
        </div>

        <Tabs defaultValue="burgers">
          <TabsList className="mb-6">
            <TabsTrigger value="burgers">Top Burgers</TabsTrigger>
            <TabsTrigger value="restaurants">Restaurants</TabsTrigger>
          </TabsList>
          <TabsContent value="burgers">
            {topBurgers && topBurgers.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
            ) : (
              <p className="text-muted-foreground">No burgers reviewed yet. <Link href="/submit" className="underline">Add the first one!</Link></p>
            )}
          </TabsContent>
          <TabsContent value="restaurants">
            {restaurants && restaurants.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {restaurants.map((r) => (
                  <RestaurantCard key={r.id} restaurant={r} />
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No restaurants yet. <Link href="/submit" className="underline">Add one!</Link></p>
            )}
          </TabsContent>
        </Tabs>
      </main>
      <SiteFooter />
    </>
  );
}
