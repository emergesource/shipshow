import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/star-rating";
import { createBurger } from "./actions";
import { Lock, Plus } from "lucide-react";
import Link from "next/link";

export default async function MenuPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: restaurants } = await supabase
    .from("restaurants")
    .select("id, name, slug")
    .eq("owner_id", user.id)
    .order("name");

  const { data: burgers } = await supabase
    .from("burgers")
    .select("id, name, slug, price_cents, avg_rating, review_count, is_secret_menu, restaurant:restaurants!inner(id, name, slug)")
    .in("restaurant_id", (restaurants ?? []).map((r) => r.id))
    .order("name");

  return (
    <>
      <SiteHeader />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">Menu management</h1>
            <p className="text-muted-foreground">Add and manage burgers for your restaurants.</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">← Dashboard</Link>
          </Button>
        </div>

        {/* Add burger form */}
        {restaurants && restaurants.length > 0 ? (
          <div className="border rounded-lg p-6 mb-8">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add a burger
            </h2>
            <form action={createBurger} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="restaurant_id">Restaurant *</Label>
                <select name="restaurant_id" required className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm">
                  <option value="">Select…</option>
                  {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="burger_name">Burger name *</Label>
                <Input id="burger_name" name="name" required className="mt-1" placeholder="Classic Smash" />
              </div>
              <div>
                <Label htmlFor="price">Price (USD)</Label>
                <Input id="price" name="price" type="number" step="0.01" min="0" className="mt-1" placeholder="12.99" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Input id="description" name="description" className="mt-1" placeholder="Double smash, American cheese, special sauce…" />
              </div>
              <div className="flex items-center gap-2 sm:col-span-2">
                <input type="checkbox" id="is_secret_menu" name="is_secret_menu" className="h-4 w-4" />
                <Label htmlFor="is_secret_menu">Secret menu item</Label>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit">Add burger</Button>
              </div>
            </form>
          </div>
        ) : (
          <div className="border rounded-lg p-6 mb-8 text-center text-muted-foreground">
            <p className="mb-3">Add a restaurant first before managing its menu.</p>
            <Button asChild><Link href="/submit">Add restaurant</Link></Button>
          </div>
        )}

        {/* Burger list */}
        {burgers && burgers.length > 0 && (
          <div>
            <h2 className="font-semibold mb-4">Your burgers ({burgers.length})</h2>
            <div className="divide-y border rounded-lg">
              {burgers.map((burger) => {
                const restaurant = Array.isArray(burger.restaurant) ? burger.restaurant[0] : burger.restaurant;
                const price = burger.price_cents ? `$${(burger.price_cents / 100).toFixed(2)}` : null;
                return (
                  <div key={burger.id} className="flex items-center justify-between p-4 gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-medium">{burger.name}</span>
                        {burger.is_secret_menu && (
                          <Badge variant="outline" className="text-amber-600 border-amber-300 text-xs">
                            <Lock className="h-2.5 w-2.5 mr-1" />Secret
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <span>{restaurant?.name}</span>
                        {price && <span>{price}</span>}
                        <StarRating rating={burger.avg_rating} size="sm" />
                        <span>({burger.review_count})</span>
                      </div>
                    </div>
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/burgers/${restaurant?.slug}/${burger.slug}`}>View</Link>
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
