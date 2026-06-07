import Link from "next/link";
import { MapPin } from "lucide-react";
import { Card, CardContent } from "./ui/card";

interface CityCardProps {
  city: {
    name: string;
    slug: string;
    state?: string | null;
    country: string;
    burger_count: number;
  };
}

export function CityCard({ city }: CityCardProps) {
  return (
    <Link href={`/cities/${city.slug}`}>
      <Card className="h-full hover:shadow-md transition-shadow cursor-pointer group">
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-lg group-hover:text-amber-600 transition-colors">
                {city.name}
              </h3>
              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                <MapPin className="h-3 w-3" />
                {city.state ? `${city.state}, ` : ""}{city.country}
              </p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold text-amber-500">{city.burger_count}</span>
              <p className="text-xs text-muted-foreground">burgers</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
