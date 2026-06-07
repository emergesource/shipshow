import Link from "next/link";
import { Lock } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { StarRating } from "./star-rating";

interface BurgerCardProps {
  burger: {
    name: string;
    slug: string;
    description?: string | null;
    price_cents?: number | null;
    avg_rating: number;
    review_count: number;
    is_secret_menu: boolean;
    restaurant: {
      name: string;
      slug: string;
    };
  };
}

export function BurgerCard({ burger }: BurgerCardProps) {
  const price = burger.price_cents ? `$${(burger.price_cents / 100).toFixed(2)}` : null;

  return (
    <Link href={`/burgers/${burger.restaurant.slug}/${burger.slug}`}>
      <Card className="h-full hover:shadow-md transition-shadow cursor-pointer group">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-semibold group-hover:text-amber-600 transition-colors leading-tight">
              {burger.name}
            </h3>
            {burger.is_secret_menu && (
              <Badge variant="outline" className="text-amber-600 border-amber-300 shrink-0 flex items-center gap-1">
                <Lock className="h-3 w-3" />
                Secret
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mb-3">{burger.restaurant.name}</p>
          {burger.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{burger.description}</p>
          )}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <StarRating rating={burger.avg_rating} size="sm" />
              <span className="text-sm font-medium">
                {burger.avg_rating > 0 ? burger.avg_rating.toFixed(1) : "—"}
              </span>
              {burger.review_count > 0 && (
                <span className="text-xs text-muted-foreground">({burger.review_count})</span>
              )}
            </div>
            {price && <span className="text-sm font-medium text-muted-foreground">{price}</span>}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
