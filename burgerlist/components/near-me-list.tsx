"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { RestaurantCard } from "./restaurant-card";
import { Skeleton } from "./ui/skeleton";
import { MapPin, AlertCircle } from "lucide-react";

interface Restaurant {
  name: string;
  slug: string;
  address?: string | null;
  avg_rating: number;
  review_count: number;
  burger_count: number;
  is_verified: boolean;
  lat?: number | null;
  lng?: number | null;
}

export function NearMeList() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const supabase = createClient();
        const { data, error: rpcError } = await supabase.rpc("nearby_restaurants", {
          p_lat: coords.latitude,
          p_lng: coords.longitude,
          p_radius_km: 25,
        });
        if (rpcError) {
          setError("Could not fetch nearby restaurants.");
        } else {
          setRestaurants(data ?? []);
        }
        setLoading(false);
      },
      () => {
        setError("Location access denied. Please enable location services.");
        setLoading(false);
      },
    );
  }, []);

  if (loading) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <MapPin className="h-4 w-4 animate-pulse" />
          Getting your location…
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground p-4 border rounded-lg">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (restaurants.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        No burger restaurants found within 25km. Be the first to{" "}
        <a href="/submit" className="text-foreground underline">add one</a>!
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {restaurants.map((r) => (
        <RestaurantCard key={r.slug} restaurant={r} />
      ))}
    </div>
  );
}
