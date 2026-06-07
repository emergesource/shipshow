import { notFound } from "next/navigation";
import Link from "next/link";
import { Globe, Phone, Clock, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BurgerCard } from "@/components/burger-card";
import { VerifiedBadge } from "@/components/verified-badge";
import { VerifyCta } from "@/components/verify-cta";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import type { Metadata } from "next";

export const revalidate = 3600;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("restaurants").select("name").eq("slug", slug).single();
  if (!data) return {};
  return { title: `${data.name} | Burgerlist` };
}

export default async function RestaurantPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("id, name, slug, address, phone, website, hours, avg_rating, review_count, burger_count, is_verified, owner_id, city:cities(name, slug, state, country)")
    .eq("slug", slug)
    .single();

  if (!restaurant) notFound();

  const { data: burgers } = await supabase
    .from("burgers")
    .select("id, name, slug, description, price_cents, avg_rating, review_count, is_secret_menu")
    .eq("restaurant_id", restaurant.id)
    .order("avg_rating", { ascending: false });

  const isOwner = user?.id === restaurant.owner_id;
  const city = Array.isArray(restaurant.city) ? restaurant.city[0] : restaurant.city;

  return (
    <>
      <SiteHeader />
      <main className="max-w-5xl mx-auto px-4 py-10">
        {/* Breadcrumb */}
        {city && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
            <Link href="/cities" className="hover:text-foreground">Cities</Link>
            <span>/</span>
            <Link href={`/cities/${city.slug}`} className="hover:text-foreground">{city.name}</Link>
            <span>/</span>
            <span>{restaurant.name}</span>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
          <div>
            {/* Header */}
            <div className="flex items-start gap-3 mb-6">
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap mb-1">
                  <h1 className="text-3xl font-bold">{restaurant.name}</h1>
                  {restaurant.is_verified && <VerifiedBadge />}
                </div>
                {restaurant.address && (
                  <p className="text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    {restaurant.address}
                  </p>
                )}
              </div>
            </div>

            {/* Info */}
            <div className="flex flex-wrap gap-3 mb-6 text-sm text-muted-foreground">
              {restaurant.phone && (
                <a href={`tel:${restaurant.phone}`} className="flex items-center gap-1.5 hover:text-foreground">
                  <Phone className="h-4 w-4" />
                  {restaurant.phone}
                </a>
              )}
              {restaurant.website && (
                <a href={restaurant.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-foreground">
                  <Globe className="h-4 w-4" />
                  Website
                </a>
              )}
            </div>

            <Separator className="mb-8" />

            {/* Menu */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Menu</h2>
                <div className="flex gap-2 text-sm text-muted-foreground">
                  <span>{restaurant.burger_count} burger{restaurant.burger_count !== 1 ? "s" : ""}</span>
                  {burgers?.some((b) => b.is_secret_menu) && (
                    <Badge variant="outline" className="text-amber-600 border-amber-300">
                      Has secret items
                    </Badge>
                  )}
                </div>
              </div>
              {burgers && burgers.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {burgers.map((burger) => (
                    <BurgerCard
                      key={burger.id}
                      burger={{ ...burger, restaurant: { name: restaurant.name, slug: restaurant.slug } }}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No burgers listed yet.</p>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-4">
            {isOwner && !restaurant.is_verified && (
              <VerifyCta restaurantId={restaurant.id} restaurantName={restaurant.name} />
            )}
            {restaurant.hours && Object.keys(restaurant.hours).length > 0 && (
              <div className="rounded-lg border p-4">
                <h3 className="font-semibold flex items-center gap-2 mb-3">
                  <Clock className="h-4 w-4 text-amber-500" />
                  Hours
                </h3>
                <dl className="space-y-1 text-sm">
                  {Object.entries(restaurant.hours as Record<string, string>).map(([day, hours]) => (
                    <div key={day} className="flex justify-between">
                      <dt className="text-muted-foreground capitalize">{day}</dt>
                      <dd>{hours}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
