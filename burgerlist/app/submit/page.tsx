import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { submitRestaurant, submitBurger } from "./actions";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Add a Burger | Burgerlist",
};

export default async function SubmitPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const [{ data: cities }, { data: restaurants }] = await Promise.all([
    supabase.from("cities").select("id, name, state, country").order("name"),
    supabase.from("restaurants").select("id, name, city:cities(name)").order("name"),
  ]);

  return (
    <>
      <SiteHeader />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold mb-2">Add to Burgerlist</h1>
        <p className="text-muted-foreground mb-8">
          Help the community discover great burgers. Add a restaurant first, then its burgers.
        </p>

        <Tabs defaultValue="restaurant">
          <TabsList className="mb-6 w-full">
            <TabsTrigger value="restaurant" className="flex-1">New restaurant</TabsTrigger>
            <TabsTrigger value="burger" className="flex-1">New burger</TabsTrigger>
          </TabsList>

          <TabsContent value="restaurant">
            <form action={submitRestaurant} className="space-y-4">
              <div>
                <Label htmlFor="name">Restaurant name *</Label>
                <Input id="name" name="name" required className="mt-1" placeholder="e.g. In-N-Out Burger" />
              </div>
              <div>
                <Label htmlFor="city_id">City *</Label>
                <select
                  id="city_id"
                  name="city_id"
                  required
                  className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                >
                  <option value="">Select a city…</option>
                  {cities?.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}{city.state ? `, ${city.state}` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="address">Address</Label>
                <Input id="address" name="address" className="mt-1" placeholder="123 Main St" />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" type="tel" className="mt-1" placeholder="+1 555-555-5555" />
              </div>
              <div>
                <Label htmlFor="website">Website</Label>
                <Input id="website" name="website" type="url" className="mt-1" placeholder="https://" />
              </div>
              <Button type="submit" className="w-full">Add restaurant</Button>
            </form>
          </TabsContent>

          <TabsContent value="burger">
            <form action={submitBurger} className="space-y-4">
              <div>
                <Label htmlFor="restaurant_id">Restaurant *</Label>
                <select
                  id="restaurant_id"
                  name="restaurant_id"
                  required
                  className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                >
                  <option value="">Select a restaurant…</option>
                  {restaurants?.map((r) => {
                    const city = Array.isArray(r.city) ? r.city[0] : r.city;
                    return (
                      <option key={r.id} value={r.id}>
                        {r.name}{city ? ` — ${city.name}` : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <Label htmlFor="burger_name">Burger name *</Label>
                <Input id="burger_name" name="name" required className="mt-1" placeholder="e.g. Double-Double" />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Input id="description" name="description" className="mt-1" placeholder="What's in it?" />
              </div>
              <div>
                <Label htmlFor="price">Price (USD)</Label>
                <Input id="price" name="price" type="number" step="0.01" min="0" className="mt-1" placeholder="12.99" />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="is_secret_menu" name="is_secret_menu" className="h-4 w-4" />
                <Label htmlFor="is_secret_menu">This is a secret menu item</Label>
              </div>
              <Button type="submit" className="w-full">Add burger</Button>
            </form>
          </TabsContent>
        </Tabs>
      </main>
      <SiteFooter />
    </>
  );
}
