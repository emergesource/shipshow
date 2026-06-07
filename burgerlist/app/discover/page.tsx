import { MapPin } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { NearMeList } from "@/components/near-me-list";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Find Burgers Near Me | Burgerlist",
  description: "Discover the best hamburgers within 25km of your current location.",
};

export default function DiscoverPage() {
  return (
    <>
      <SiteHeader />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2 mb-2">
            <MapPin className="h-7 w-7 text-amber-500" />
            Burgers near me
          </h1>
          <p className="text-muted-foreground">
            Showing restaurants within 25km. We need your location to find them.
          </p>
        </div>
        <NearMeList />
      </main>
      <SiteFooter />
    </>
  );
}
