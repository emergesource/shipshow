import Link from "next/link";
import { MapPin } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { StarRating } from "./star-rating";
import { VerifiedBadge } from "./verified-badge";

interface RestaurantCardProps {
  restaurant: {
    name: string;
    slug: string;
    address?: string | null;
    avg_rating: number;
    review_count: number;
    burger_count: number;
    is_verified: boolean;
  };
}

export function RestaurantCard({ restaurant }: RestaurantCardProps) {
  return (
    <Link href={`/restaurants/${restaurant.slug}`}>
      <Card className="h-full hover:shadow-md transition-shadow cursor-pointer group">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="font-semibold group-hover:text-amber-600 transition-colors leading-tight">
              {restaurant.name}
            </h3>
            {restaurant.is_verified && <VerifiedBadge size="sm" />}
          </div>
          {restaurant.address && (
            <p className="text-xs text-muted-foreground flex items-center gap-1 mb-3">
              <MapPin className="h-3 w-3 shrink-0" />
              {restaurant.address}
            </p>
          )}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <StarRating rating={restaurant.avg_rating} size="sm" />
              <span className="text-sm font-medium">
                {restaurant.avg_rating > 0 ? restaurant.avg_rating.toFixed(1) : "—"}
              </span>
              {restaurant.review_count > 0 && (
                <span className="text-xs text-muted-foreground">({restaurant.review_count})</span>
              )}
            </div>
            <span className="text-xs text-muted-foreground">
              {restaurant.burger_count} burger{restaurant.burger_count !== 1 ? "s" : ""}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
