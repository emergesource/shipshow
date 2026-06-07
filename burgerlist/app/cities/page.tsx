import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CityCard } from "@/components/city-card";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Top Burger Cities | Burgerlist",
  description: "Browse every city ranked by burger scene. Find where the best burgers are served.",
};

export default async function CitiesPage() {
  const supabase = await createClient();
  const { data: cities } = await supabase
    .from("cities")
    .select("id, name, slug, state, country, burger_count")
    .order("burger_count", { ascending: false });

  const grouped = (cities ?? []).reduce<Record<string, typeof cities>>((acc, city) => {
    const key = city.country;
    if (!acc[key]) acc[key] = [];
    acc[key]!.push(city);
    return acc;
  }, {});

  return (
    <>
      <SiteHeader />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold mb-2">Top burger cities</h1>
        <p className="text-muted-foreground mb-8">
          {cities?.length ?? 0} cities tracked — ranked by number of reviewed burgers.
        </p>
        {Object.entries(grouped).map(([country, countryCities]) => (
          <div key={country} className="mb-10">
            <h2 className="text-lg font-semibold mb-4 text-muted-foreground">{country}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {countryCities?.map((city) => (
                <CityCard key={city.id} city={city} />
              ))}
            </div>
          </div>
        ))}
        {(!cities || cities.length === 0) && (
          <p className="text-muted-foreground">No cities yet. Be the first to add a burger!</p>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
